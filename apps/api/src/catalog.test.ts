import { describe, expect, it } from "vitest";
import { exercises } from "@ecoseries/catalog";
import { solve } from "@ecoseries/engine";
import { valueAt, fromFuture, loan, references } from "../../../tests/fixtures/catalog-reference";
import type { SolveResponse } from "@ecoseries/contracts";
type Metrics = SolveResponse["metrics"];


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
