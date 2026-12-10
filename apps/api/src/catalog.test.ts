import { describe, expect, it } from "vitest";
import { exercises } from "@ecoseries/catalog";
import { solve } from "@ecoseries/engine";
import type { SolveResponse } from "@ecoseries/contracts";

function valueAt(A1: number, G: number, i: number, n: number, focal: number, first = 1) {
  let total = 0;
  for (let j = 0; j < n; j++) total += (A1 + j * G) * (1 + i) ** (focal - first - j);
  return total;
}
function fromPresent(P: number, G: number, i: number, n: number) {
  return (P - valueAt(0, G, i, n, 0)) / valueAt(1, 0, i, n, 0);
}
function fromFuture(F: number, G: number, i: number, n: number, first = 1) {
  return (F - valueAt(0, G, i, n, n, first)) / valueAt(1, 0, i, n, n, first);
}
function loan(principal: number, term: number, i: number, extra: number, starts = 7) {
  const installment = principal / valueAt(1, 0, i, term, 0);
  let paymentsAt12 = 0;
  for (let t = 1; t < 12; t++) paymentsAt12 += (installment + (t >= starts ? extra * (t - 6) : 0)) * (1 + i) ** (12 - t);
  return { installment, settlement: principal * (1 + i) ** 12 - paymentsAt12 };
}

type Metrics = SolveResponse["metrics"];
const references: Record<string, () => Partial<Metrics>> = {
  "p26-11": () => ({ P: valueAt(1200, 300, .15, 11, 0) }),
  "p26-12": () => ({ P: valueAt(90, -5, .015, 13, 0) }),
  "p26-13": () => ({ A1: fromPresent(4000, 250, .12, 5) }),
  "p26-14": () => ({ P: valueAt(25000, 1800, .08, 10, 0) }),
  "p26-15": () => ({ A1: fromFuture(190500, 1200, .05, 15) }),
  "p26-16": () => loan(250000, 48, .0125, 12000),
  "r-1": () => ({ P: valueAt(1000, 250, .12, 5, 0) }),
  "r-2": () => ({ Ae: valueAt(1000, 300, .1, 6, 6) / valueAt(1, 0, .1, 6, 6) }),
  "r-3": () => ({ F: valueAt(1200, -200, .1, 5, 5) }),
  "c-1": () => ({ n: 11, P: valueAt(30000, -2000, .0927, 11, 0) }),
  "c-2": () => ({ F: valueAt(300 * 180 / 2, 300 * 20 / 2, .0066, 12, 12) }),
  "c-3": () => ({}),
  "c-4": () => ({ n: 21, P: valueAt(40000, -1500, .0404, 21, 0) }),
  "c-5": () => ({ ...loan(300000, 36, 1.02 ** (1 / 3) - 1, 8000), excess: 0 }),
  "c-6": () => ({ A1: fromPresent(8000, 500, .15, 5) }),
  "c-7": () => ({ Xn: fromPresent(3800, -90, .09, 7) - 6 * 90 }),
};

describe("Ejercicios de Emir Vargas verificados por suma directa", () => {
  it.each(exercises)("$id · $title", exercise => {
    const result = solve(exercise.input);
    if (exercise.id === "c-3") {
      const i = 1.005 ** 6 - 1;
      const present = (n: number) => valueAt(400, 150, i, n, 0);
      expect(result.status).toBe("search_limit");
      expect(result.derived.n).toBeUndefined();
      expect(result.alternatives.map(item => item.values.n)).toEqual([24, 25]);
      expect(result.alternatives[0]?.values.P).toBeCloseTo(present(24), 7);
      expect(result.alternatives[1]?.values.P).toBeCloseTo(present(25), 7);
      expect(Array.from({ length: 600 }, (_, j) => Math.abs(present(j + 1) - 33558)).every(residual => residual > .5)).toBe(true);
      return;
    }
    expect(result.status).toBe("solved");
    expect(result.verification.every(check => check.passed)).toBe(true);
    for (const [key, expected] of Object.entries(references[exercise.id]!())) {
      expect(result.metrics[key as keyof Metrics]).toBeCloseTo(expected, 7);
    }
  });
  it("verifica las dos variantes temporales sin modificar los datos del libro", () => {
    const saving = exercises.find(exercise => exercise.id === "p26-15")!.variants![0]!;
    expect(solve(saving.input).derived.A1).toBeCloseTo(fromFuture(190500, 1200, .05, 15, 0), 8);
    const payment = exercises.find(exercise => exercise.id === "p26-16")!.variants![0]!;
    expect(solve(payment.input).metrics.settlement).toBeCloseTo(loan(250000, 48, .0125, 12000, 8).settlement, 7);
  });
});
