import type { CashFlow, SolutionStep, SolveResponse, Values } from "@ecoseries/contracts";

export const limits: SolveResponse["limits"] = { periods: [1, 600], rates: [-0.95, 10] };
export const tolerance = (expected: number, actual: number, absolute = 0) =>
  absolute + 1e-8 + 2e-10 * Math.max(Math.abs(expected), Math.abs(actual));
export const close = (expected: number, actual: number, absolute = 0) =>
  Number.isFinite(actual) && Math.abs(expected - actual) <= tolerance(expected, actual, absolute);

export function factors(i: number, n: number, advance = false) {
  const log = Math.log1p(i);
  const q = Math.exp(n * log);
  let pa: number;
  let pg: number;
  if (i === 0) {
    pa = n;
    pg = n * (n - 1) / 2;
  } else if (Math.abs(n * log) < 0.08) {
    pa = 0;
    pg = 0;
    for (let t = 1; t <= n; t++) {
      const weight = Math.exp(-t * log);
      pa += weight;
      pg += (t - 1) * weight;
    }
  } else {
    pa = -Math.expm1(-n * log) / i;
    pg = n === 1 ? 0 : (pa - n * Math.exp(-n * log)) / i;
  }
  if (advance) { pa *= 1 + i; pg *= 1 + i; }
  return { pa, pg, fa: pa * q, fg: pg * q, ag: pg / pa, q };
}

export function discountedFlows(payments: number[], i: number | undefined, horizon: number): CashFlow[] {
  const log = i === undefined ? null : Math.log1p(i);
  let presentAccumulated = 0;
  let futureAccumulated = 0;
  return payments.map((payment, t) => {
    if (log === null) {
      return { t, payment, discount: null, present: null, presentAccumulated: null, future: null, futureAccumulated: null };
    }
    const discount = Math.exp(-t * log);
    const present = payment * discount;
    const future = payment * Math.exp((horizon - t) * log);
    presentAccumulated += present;
    futureAccumulated += future;
    return { t, payment, discount, present, presentAccumulated, future, futureAccumulated };
  });
}

export function addStep(steps: SolutionStep[], step: Omit<SolutionStep, "number">) {
  steps.push({ ...step, number: steps.length + 1 });
}

export function mathNumber(value: number) {
  return value.toString().replace(/e([+-]?\d+)$/, "\\times 10^{$1}");
}

export function substitution(values: Values) {
  return Object.entries(values).map(([key, value]) => String.raw`${key}=${mathNumber(value)}`).join("\\quad ");
}
