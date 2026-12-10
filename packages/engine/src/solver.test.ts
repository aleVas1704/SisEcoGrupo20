import { describe, expect, it } from "vitest";
import { effectiveRate, factors, solve } from "./index.ts";
import type { SolveInput, Values } from "@ecoseries/contracts";

const run = (known: Values = {}, extra: Partial<Extract<SolveInput, { mode: "simple" }>> = {}) => solve({ mode: "simple", known, ...extra });
function sum(a: number, g: number, i: number, n: number, focal: number) {
  return Array.from({ length: n }, (_, j) => (a + j * g) * (1 + i) ** (focal - j - 1)).reduce((total, value) => total + value, 0);
}

describe("factores e inferencia de gradientes", () => {
  it.each([0, 1e-12, -1e-12, 0.12, -0.18])("verifica factores con sumatoria independiente para i=%s", i => {
    const f = factors(i, 11);
    expect(f.pa).toBeCloseTo(sum(1, 0, i, 11, 0), 8);
    expect(f.pg).toBeCloseTo(sum(0, 1, i, 11, 0), 8);
    expect(f.fa).toBeCloseTo(sum(1, 0, i, 11, 11), 8);
    expect(f.fg).toBeCloseTo(sum(0, 1, i, 11, 11), 8);
  });
  it("conserva ceros, gradientes negativos y periodos sin interés", () => {
    const r = run({ A1: 0, G: -15, n: 3, i: 0 });
    expect(r.known.A1).toBe(0);
    expect(r.metrics).toMatchObject({ P: -45, F: -45, Ae: -15, Xn: -30, S: -45 });
    expect(r.cashFlows.map(row => row.payment)).toEqual([0, 0, -15, -30]);
    expect(r.verification.every(check => check.passed)).toBe(true);
  });
  it("distingue n=1 de un gradiente conocido", () => {
    const r = run({ A1: 250, i: 0, n: 1 }, { target: "F" });
    expect(r.status).toBe("solved");
    expect(r.metrics.F).toBe(250);
    expect(r.missing).toContain("G");
  });
  it("deduce equivalencias uniformes aunque la tasa y el plazo sigan abiertos", () => {
    expect(run({ G: 0, Ae: 25 }, { target: "A1" })).toMatchObject({ status: "solved", derived: { A1: 25 } });
    expect(run({ n: 4, Ae: 25, A1: 25 }, { target: "G" })).toMatchObject({ status: "solved", derived: { G: 0, S: 100 } });
  });
  it("infiere el interés cero por igualdad no nula entre P y F", () => {
    expect(run({ P: 50, F: 50 }, { target: "i" })).toMatchObject({ status: "solved", derived: { i: 0, S: 50 } });
  });
  it.each(["P", "F", "Ae", "S", "Xn"] as const)("despeja A1 y G con %s", key => {
    const n = 6;
    const i = 0.042;
    const A1 = 231;
    const G = -19;
    const references = { P: sum(A1, G, i, n, 0), F: sum(A1, G, i, n, n),
      Ae: sum(A1, G, i, n, 0) / sum(1, 0, i, n, 0), S: sum(A1, G, 0, n, 0), Xn: A1 + 5 * G };
    expect(run({ G, i, n, [key]: references[key] }).derived.A1).toBeCloseTo(A1, 8);
    expect(run({ A1, i, n, [key]: references[key] }).derived.G).toBeCloseTo(G, 8);
  });
  it("resuelve un sistema completo y verifica restricciones adicionales", () => {
    const p = sum(231, -19, .042, 6, 0);
    expect(run({ P: p, Xn: 136, i: .042, n: 6 }).derived).toMatchObject({ A1: expect.closeTo(231), G: expect.closeTo(-19) });
    expect(run({ P: p, Xn: 136, S: 5, i: .042, n: 6 }).status).toBe("inconsistent");
    expect(run({ P: p, F: p * 1.042 ** 6, i: .042, n: 6 }, { target: "Ae" })).toMatchObject({ status: "solved", missing: expect.arrayContaining(["A1", "G"]) });
  });
  it("deduce gradiente y plazo desde pagos e identifica duplicados contradictorios", () => {
    const r = run({ Xn: 10, i: 0 }, { payments: [{ t: 2, value: 90 }, { t: 5, value: 60 }] });
    expect(r.derived).toMatchObject({ A1: 100, G: -10, n: 10, P: 550 });
    expect(run({}, { payments: [{ t: 4, value: 1 }, { t: 4, value: 2 }] }).status).toBe("inconsistent");
    expect(run({ n: 2 }, { payments: [{ t: 3, value: 1 }] }).status).toBe("inconsistent");
  });
  it("distingue plazo logarítmico, plazo discreto y plazo fraccionario", () => {
    expect(run({ P: 410, F: 410 * 1.09 ** 10, i: .09 }, { target: "n" }).derived.n).toBe(10);
    expect(run({ A1: 40, G: 17, i: .07, P: sum(40, 17, .07, 8, 0) }, { target: "n" }).derived.n).toBe(8);
    const result = run({ A1: 10, G: 2, Xn: 13, i: 0 });
    expect(result.status).toBe("inconsistent");
    expect(result.alternatives.map(branch => branch.values.n)).toEqual([2, 3]);
  });
  it("detecta un par de raíces y una raíz tangente", () => {
    // P=100x-120x², con x=1/(1+i). El vértice es x=5/12.
    const r = run({ A1: 100, G: -220, n: 2, P: 20 }, { target: "i" });
    expect(r.status).toBe("multiple");
    expect(r.alternatives.map(branch => branch.values.i)).toEqual([expect.closeTo(1), expect.closeTo(2)]);
    const tangent = run({ A1: 100, G: -220, n: 2, P: 100 * 100 / 480 }, { target: "i" });
    expect(tangent.status).toBe("solved");
    expect(tangent.derived.i).toBeCloseTo(1.4, 6);
  });
  it("busca plazo y tasa conjuntamente y conserva los datos de entrada", () => {
    const P = sum(180, 28, .084, 7, 0);
    const r = run({ A1: 180, G: 28, P, F: sum(180, 28, .084, 7, 7) });
    expect(r.status).toBe("solved");
    expect(r.known.P).toBe(P);
    expect(r.derived.n).toBe(7);
    expect(r.derived.i).toBeCloseTo(.084, 8);
  });
  it("separa ausencia de datos, entrada inválida y desbordamiento", () => {
    expect(solve({ mode: "simple", known: { A1: null, i: null } }).status).toBe("insufficient");
    expect(run({ A1: 100, G: 0 }).missing).toContain("n");
    expect(run({ i: -1 }).status).toBe("invalid");
    expect(run({ n: 1.5 }).status).toBe("invalid");
    expect(run({ A1: 1e15, G: 0, n: 600, i: 100 }).status).toBe("search_limit");
  });
});

describe("tasas y calendarios", () => {
  it("iguala la capitalización efectiva, nominal y continua", () => {
    expect(effectiveRate({ kind: "effective", value: .12, period: "year" }, "month")).toBeCloseTo(1.12 ** (1 / 12) - 1, 12);
    expect(effectiveRate({ kind: "nominal", value: .08, period: "year", compounds: 4 }, "month")).toBeCloseTo(1.02 ** (1 / 3) - 1, 12);
    expect(effectiveRate({ kind: "continuous", value: .12, period: "year" }, "quarter")).toBeCloseTo(Math.exp(.03) - 1, 12);
    expect(run({ i: 0.1 }, { paymentPeriod: "month", rate: { kind: "effective", value: .1, period: "year" } }).status).toBe("inconsistent");
  });
  it("combina pagos anticipados, diferidos, únicos y negativos", () => {
    const r = solve({ mode: "segmented", known: { i: .1 }, horizon: 5, focal: 2,
      segments: [{ start: 0, count: 1, A1: -200, G: 0 }, { start: 3, count: 3, A1: 80, G: 10 }, { start: 4, count: 1, A1: 25, G: 0 }] });
    expect(r.cashFlows.map(row => row.payment)).toEqual([-200, 0, 0, 80, 115, 100]);
    expect(r.metrics.focalValue).toBeCloseTo(-200 * 1.1 ** 2 + 80 / 1.1 + 115 / 1.1 ** 2 + 100 / 1.1 ** 3, 9);
    expect(r.verification[0]?.passed).toBe(true);
  });
  it("distingue liquidación anterior y posterior, e informa el exceso", () => {
    const loan = { principal: 120, term: 4, adjustments: [{ start: 1, count: 1, A1: 10, G: 0 }] };
    const before = solve({ mode: "loan", known: { i: 0 }, loan: { ...loan, settlement: { t: 2, timing: "before" } } });
    const after = solve({ mode: "loan", known: { i: 0 }, loan: { ...loan, settlement: { t: 2, timing: "after" } } });
    expect(before.metrics).toMatchObject({ installment: 30, settlement: 80 });
    expect(after.metrics.settlement).toBe(50);
    expect(before.cashFlows[2]?.payment).toBe(after.cashFlows[2]?.payment);
    const excess = solve({ mode: "loan", known: { i: 0 }, loan: { ...loan, adjustments: [{ start: 1, count: 1, A1: 200, G: 0 }], settlement: { t: 2, timing: "before" } } });
    expect(excess.metrics).toMatchObject({ settlement: 0, excess: 110 });
  });
});
