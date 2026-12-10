import type { SolutionStep, SolveRequest, Values } from "@ecoseries/contracts";
import { addStep, close, factors, mathNumber, substitution } from "./math.ts";

type Row = { key: string; a: number; g: number; value: number; absolute: number };
export const financial = ["P", "F", "Ae"] as const;

export function baseRows(v: Values, payments: SolveRequest["payments"], absolute: number): Row[] {
  const { A1, G, n, Xn, S, Ae } = v;
  const rows: Row[] = [];
  if (A1 !== undefined) rows.push({ key: "A1", a: 1, g: 0, value: A1, absolute });
  if (G !== undefined) rows.push({ key: "G", a: 0, g: 1, value: G, absolute });
  for (const { t, value } of payments) rows.push({ key: "X_{" + t + "}", a: 1, g: t - 1, value, absolute });
  if (n !== undefined) {
    if (Xn !== undefined) rows.push({ key: "Xn", a: 1, g: n - 1, value: Xn, absolute });
    if (S !== undefined) rows.push({ key: "S", a: n, g: n * (n - 1) / 2, value: S, absolute });
  }
  if ((n === 1 || G === 0) && Ae !== undefined) rows.push({ key: "Ae", a: 1, g: 0, value: Ae, absolute });
  return rows;
}

export function linear(rows: Row[]) {
  let low: Row | undefined;
  let high: Row | undefined;
  for (const row of rows) {
    if (row.a === 0) continue;
    if (!low || row.g / row.a < low.g / low.a) low = row;
    if (!high || row.g / row.a > high.g / high.a) high = row;
  }
  const gradient = rows.find(row => row.a === 0);
  const pair: Row[] = [];
  const point: Pick<Values, "A1" | "G"> = {};
  if (gradient) {
    point.G = gradient.value / gradient.g;
    pair.push(gradient);
  }
  if (low && point.G !== undefined) {
    point.A1 = (low.value - low.g * point.G) / low.a;
    pair.push(low);
  } else if (low && high) {
    const slope = low.g / low.a;
    const span = high.g / high.a - slope;
    const intercept = low.value / low.a;
    pair.push(low);
    if (span > 1e-11 * Math.max(1, Math.abs(slope), Math.abs(high.g / high.a))) {
      point.G = (high.value / high.a - intercept) / span;
      point.A1 = intercept - slope * point.G;
      pair.push(high);
    } else if (slope === 0) {
      point.A1 = intercept;
    }
  }
  const predict = (a: number, g: number): number | undefined => {
    if ((a === 0 || point.A1 !== undefined) && (g === 0 || point.G !== undefined)) {
      return a * (point.A1 ?? 0) + g * (point.G ?? 0);
    }
    if (low && a !== 0 && Math.abs(g / a - low.g / low.a) <= 1e-11 * Math.max(1, Math.abs(g / a))) {
      return low.value / low.a * a;
    }
    return undefined;
  };
  const conflicts = rows.flatMap(row => {
    const predicted = predict(row.a, row.g);
    return predicted !== undefined && !close(row.value, predicted, row.absolute) ? [row.key] : [];
  });
  return { point, pair, predict, conflicts };
}

export function analyze(v: Values, payments: SolveRequest["payments"], absolute: number, advance = false) {
  const n = v.n;
  const f = v.i !== undefined && n !== undefined ? factors(v.i, n, advance) : undefined;
  if (f && (!Object.values(f).every(Number.isFinite) || Math.min(f.pa, f.fa, f.q) <= 0)) {
    return { values: v, conflicts: ["rango numérico"], pairs: [] as Row[], residual: undefined, limited: true };
  }
  const rows = baseRows(v, payments, absolute);
  const initial = linear(rows);
  const candidates = f ? [
    { key: "P", a: f.pa, g: f.pg },
    { key: "F", a: f.fa, g: f.fg },
    { key: "Ae", a: 1, g: f.ag },
  ] as const : [];
  let residual: { key: string; value: number; computed: number } | undefined;
  const financialRows = candidates.filter(row => v[row.key] !== undefined);
  for (const row of financialRows) {
    const value = v[row.key]!;
    const computed = initial.predict(row.a, row.g);
    if (computed !== undefined) {
      residual ??= { key: row.key, value, computed };
    }
  }
  // Use a signed equation for root finding even when several financial restrictions exist.
  const first = financialRows[0];
  const second = financialRows[1];
  for (const row of financialRows) rows.push({ ...row, value: v[row.key]!, absolute });
  if (!residual && first && second) {
    residual = { key: second.key, value: v[second.key]!, computed: v[first.key]! * (second.a / first.a) };
  }
  const solved = linear(rows);
  const values = { ...solved.point, ...v };
  const projections = [...candidates, ...(n === undefined ? [] : [
    { key: "Xn", a: 1, g: n - 1 } as const,
    { key: "S", a: n, g: n * (n - 1) / 2 } as const,
  ])];
  for (const row of projections) {
    const result = solved.predict(row.a, row.g);
    if (result !== undefined) values[row.key] ??= result;
  }
  if ((n === 1 || values.G === 0) && values.A1 !== undefined) values.Ae ??= values.A1;
  if (v.i === 0) {
    const equivalence = values.P ?? values.F ?? values.S;
    if (equivalence !== undefined) {
      values.P ??= equivalence;
      values.F ??= equivalence;
      values.S ??= equivalence;
    }
  }
  const financialValues = financial.flatMap(key => values[key] === undefined ? [] : [values[key]]);
  if (financialValues.length && financialValues.every(value => value === 0)) {
    for (const key of financial) values[key] ??= 0;
  }
  const conflicts = [...solved.conflicts];
  if (n !== undefined && payments.some(p => p.t > n)) conflicts.push("pago fuera de n");
  if (values.G === 0 && values.A1 !== undefined) {
    if (v.Xn !== undefined && !close(v.Xn, values.A1, absolute)) conflicts.push("Xn");
    values.Xn ??= values.A1;
  }
  if (financialValues.some(value => Math.sign(value) !== Math.sign(financialValues[0]!) && !close(value, financialValues[0]!, absolute))) conflicts.push("P, F y Ae");
  if (v.i === 0 && values.S !== undefined && values.P !== undefined && !close(values.S, values.P, absolute)) conflicts.push("P y S a tasa cero");
  return { values, conflicts, pairs: solved.pair, residual, limited: !Object.values(values).every(Number.isFinite) };
}

export function explainLinear(before: Values, after: ReturnType<typeof analyze>, steps: SolutionStep[], advance = false) {
  const { values, pairs } = after;
  const newPoint: Values = {};
  if (before.G === undefined && values.G !== undefined) newPoint.G = values.G;
  if (before.A1 === undefined && values.A1 !== undefined) newPoint.A1 = values.A1;
  if (Object.keys(newPoint).length) {
    const two = pairs.length === 2;
    addStep(steps, {
      ruleId: two ? "independent-restrictions" : "single-restriction",
      title: two ? "Resolver las restricciones independientes" : "Deducir un parámetro de la serie",
      explanation: "Cada pago o equivalencia aporta una ecuación lineal en el primer pago y el gradiente.",
      formula: "c_j=a_j A_1+b_j G",
      rearrangement: two
        ? "G=\\frac{a_1c_2-a_2c_1}{a_1b_2-a_2b_1},\\quad A_1=\\frac{c_1b_2-c_2b_1}{a_1b_2-a_2b_1}"
        : "A_1=c_j/a_j\\quad\\text{si } b_j=0",
      substitution: pairs.map(row => [mathNumber(row.value), "=", mathNumber(row.a), " A_1+(", mathNumber(row.g), ")G"].join("")).join("\\quad;\\quad "),
      inputs: [...new Set([...pairs.map(row => row.key), ...(before.n === undefined ? [] : ["n"]), ...(pairs.some(row => financial.includes(row.key as typeof financial[number])) && before.i !== undefined ? ["i"] : [])])], outputs: newPoint,
    });
  }
  const economic: Values = {};
  for (const key of ["Xn", "S"] as const) {
    if (before[key] === undefined && values[key] !== undefined) economic[key] = values[key];
  }
  const { A1, G, n } = values;
  const arithmeticSubstitution = A1 !== undefined && G !== undefined && n !== undefined
    ? "X_n=" + mathNumber(A1) + "+(" + n + "-1)(" + mathNumber(G) + "),\\quad S="
      + "\\frac{" + n + "[2(" + mathNumber(A1) + ")+(" + n + "-1)(" + mathNumber(G) + ")]}{2}"
    : substitution(Object.fromEntries(Object.entries(before).filter(([key]) => ["A1", "G", "n", "P", "F", "i", "S"].includes(key))));
  if (Object.keys(economic).length) addStep(steps, {
    ruleId: "arithmetic-projections", title: "Último pago y suma aritmética",
    explanation: values.i === 0 && values.n === undefined
      ? "A tasa cero, el total nominal coincide con las equivalencias monetarias."
      : "La última cuota acumula n−1 incrementos. La suma es el número de cuotas por la media de los extremos.",
    formula: values.i === 0 && values.n === undefined ? "P=F=S" : "X_t=A_1+(t-1)G",
    rearrangement: values.n === undefined ? "" : "X_n=A_1+(n-1)G,\\quad S=n(2A_1+(n-1)G)/2",
    substitution: arithmeticSubstitution,
    inputs: values.i === 0 && values.n === undefined ? ["i", ...["P", "F", "S"].filter(key => before[key as keyof Values] !== undefined)] : [...new Set([...pairs.map(row => row.key), ...["n", "i"].filter(key => before[key as keyof Values] !== undefined)])], outputs: economic,
  });
  const equivalents: Values = {};
  for (const key of financial) {
    if (before[key] === undefined && values[key] !== undefined) equivalents[key] = values[key];
  }
  if (Object.keys(equivalents).length) {
    const f = values.i !== undefined && values.n !== undefined ? factors(values.i, values.n, advance) : undefined;
    const simpleAnnuity = values.n === 1 || values.G === 0;
    const special = values.i === 0 && values.S !== undefined ? "P=F=S" : simpleAnnuity ? "Ae=A_1" : "P=0\\iff F=0\\iff Ae=0";
    const factorSubstitution = A1 !== undefined && G !== undefined && f
      ? "P=(" + mathNumber(A1) + ")(" + mathNumber(f.pa) + ")+(" + mathNumber(G) + ")(" + mathNumber(f.pg) + ")"
      : substitution(before);
    addStep(steps, {
      ruleId: "financial-equivalence", title: "Equivalencias financieras",
      explanation: f ? "Los factores trasladan la misma serie a hoy, al horizonte y a cuotas uniformes." + (advance ? " Los pagos anticipados ocurren de t=0 a t=n−1." : "")
        : values.i === 0 && values.S !== undefined ? "Sin interés, descontar y capitalizar conserva la suma."
        : simpleAnnuity ? "En una serie uniforme o con una sola cuota, la anualidad equivalente es el primer pago."
        : "Todos los factores de equivalencia son positivos. Una equivalencia cero implica que las demás también son cero.",
      formula: f ? "P=A_1(P/A)+G(P/G)" : special, rearrangement: f ? "F=P(1+i)^n,\\quad Ae=P/(P/A)" : "",
      substitution: f ? factorSubstitution : substitution(equivalents),
      inputs: [...new Set([...pairs.map(row => row.key), ...["i", "n"].filter(key => values[key as keyof Values] !== undefined), ...(pairs.length ? [] : Object.keys(before))])], outputs: equivalents,
    });
  }
}
