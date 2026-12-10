import { analyze } from "./linear.ts";
import { close, limits } from "./math.ts";
import type { SolveRequest, Values } from "@ecoseries/contracts";

export type Root = { i: number; interval: [number, number]; iterations: number; tangent: boolean };
const xTolerance = 1e-13;

function refine(fn: (x: number) => number, left: number, right: number, tangent: boolean): Root {
  const interval: [number, number] = [Math.expm1(left), Math.expm1(right)];
  let iterations = 0;
  const sign = Math.sign(fn(left));
  while (right - left > xTolerance && iterations++ < 85) {
    const mid = (left + right) / 2;
    if (tangent) {
      const a = (2 * left + right) / 3;
      const b = (left + 2 * right) / 3;
      if (Math.abs(fn(a)) <= Math.abs(fn(b))) right = b;
      else left = a;
    } else {
      const value = fn(mid);
      if (value === 0) { left = mid; right = mid; }
      else if (Math.sign(value) === sign) left = mid;
      else right = mid;
    }
  }
  return { i: Math.expm1((left + right) / 2), interval, iterations, tangent };
}

export function searchRates(values: Values, payments: SolveRequest["payments"], absolute: number, grid: number, advance = false) {
  const fn = (x: number) => {
    const result = analyze({ ...values, i: Math.expm1(x) }, payments, absolute, advance);
    const r = result.residual;
    if (!r || result.limited) return NaN;
    return (r.computed - r.value) / Math.max(1, Math.abs(r.value), Math.abs(r.computed));
  };
  const start = Math.log1p(limits.rates[0]);
  const end = Math.log1p(limits.rates[1]);
  const probes = [start, start / 2, 0, end / 2, end].map(fn);
  if (!probes.some(y => Number.isFinite(y) && Math.abs(y) > 2e-11)) {
    return { informative: false, roots: [] as Root[] };
  }
  const xs = Array.from({ length: grid + 1 }, (_, j) => start + (end - start) * j / grid);
  xs.push(0);
  xs.sort((a, b) => a - b);
  const ys = xs.map(fn);
  const roots: Root[] = [];
  const accept = (root: Root) => {
    const result = analyze({ ...values, i: root.i }, payments, absolute, advance);
    const r = result.residual;
    if (!result.limited && !result.conflicts.length && r && close(r.value, r.computed, absolute)
      && !roots.some(other => Math.abs(other.i - root.i) < 1e-8 * (1 + Math.abs(root.i)))) roots.push(root);
  };
  for (let j = 0; j < xs.length; j++) {
    const x = xs[j]!;
    const y = ys[j]!;
    const l = ys[j - 1]!;
    const r = ys[j + 1]!;
    if (!Number.isFinite(y)) continue;
    if (Math.abs(y) < 1e-12) accept({ i: Math.expm1(x), interval: [Math.expm1(x), Math.expm1(x)], iterations: 0, tangent: false });
    if (y * r < 0) accept(refine(fn, x, xs[j + 1]!, false));
    if (y * l > 0 && y * r > 0 && Math.abs(y) < Math.min(Math.abs(l), Math.abs(r))) {
      const left = xs[j - 1]!;
      const right = xs[j + 1]!;
      // A sampled extremum can hide two crossings within a grid interval.
      const direction = Math.sign(y);
      let a = left;
      let b = right;
      for (let k = 0; k < 48; k++) {
        const m1 = (2 * a + b) / 3;
        const m2 = (a + 2 * b) / 3;
        if (direction * fn(m1) < direction * fn(m2)) b = m2;
        else a = m1;
      }
      const extreme = (a + b) / 2;
      if (direction * fn(extreme) < -1e-12) {
        accept(refine(fn, left, extreme, false));
        accept(refine(fn, extreme, right, false));
      } else if (Math.abs(fn(extreme)) < 1e-10) {
        accept(refine(fn, left, right, true));
      }
    }
  }
  return { informative: true, roots: roots.sort((a, b) => a.i - b.i) };
}
