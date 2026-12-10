import { periods, solveRequestSchema, variables } from "@ecoseries/contracts";
import type { PaymentPeriod, RateDefinition, SolveRequest, SolveResponse, Values } from "@ecoseries/contracts";
import { analyze, explainLinear, financial } from "./linear.ts";
import { addStep, close, discountedFlows, limits, mathNumber, substitution, tolerance } from "./math.ts";
import { searchRates, type Root } from "./numerical.ts";
import { solveScheduled } from "./scheduled.ts";
import { assist } from "./assistance.ts";

export function effectiveRate(rate: RateDefinition, destination: PaymentPeriod, paymentMonths?: number): number {
  const ratio = (destination === "custom" ? paymentMonths! : periods[destination]) / (rate.period === "custom" ? rate.months! : periods[rate.period]);
  if (rate.kind === "continuous") return Math.expm1(rate.value * ratio);
  const m = rate.kind === "nominal" ? rate.compounds : 1;
  if (!m || rate.value / m <= -1) return NaN;
  return Math.expm1(Math.log1p(rate.value / m) * m * ratio);
}

function finalize(result: SolveResponse, values: Values, numerical: Values = {}) {
  for (const key of variables) {
    const value = values[key];
    if (value !== undefined && Number.isFinite(value)) {
      if (result.known[key] === undefined) result.derived[key] = value;
      result.provenance[key] = result.known[key] !== undefined ? "input" : numerical[key] !== undefined ? "numerical" : "rule";
    }
  }
  result.metrics = { ...result.known, ...result.derived, ...result.metrics };
  result.missing = variables.filter(key => result.metrics[key] === undefined);
  return result;
}

function discreteAlternatives(v: Values, input: SolveRequest, key: keyof Values, periodsToCheck: number[]) {
  const target = v[key]!;
  return periodsToCheck.flatMap(n => {
    if (n < 1 || n > limits.periods[1] || input.payments.some(payment => payment.t > n)) return [];
    const trial = { ...v, n };
    delete trial[key];
    const checked = analyze(trial, input.payments, 0, input.mode === "simple" && input.timing === "advance");
    const actual = checked.values[key];
    return actual === undefined || !Number.isFinite(actual) || checked.limited || checked.conflicts.length
      ? [] : [{ values: checked.values, residual: actual - target, approximate: true }];
  });
}

function solveSimple(input: Extract<SolveRequest, { mode: "simple" }>, v: Values, result: SolveResponse): SolveResponse {
  const absolute = input.amountTolerance ?? 0;
  const advance = input.timing === "advance";
  const { steps, warnings } = result;
  const stop = (status: SolveResponse["status"], code: string, message: string, values: Values = v) => {
    result.status = status;
    warnings.push({ code, severity: status === "search_limit" ? "warning" : "error", message });
    return finalize(result, values);
  };
  if (input.revenue) {
    const { units, price, increment, saving } = input.revenue;
    const A1 = units * price * saving;
    const G = units * increment * saving;
    if ((v.A1 !== undefined && !close(v.A1, A1, absolute)) || (v.G !== undefined && !close(v.G, G, absolute))) {
      return stop("inconsistent", "revenue-conflict", "Los datos de ingresos contradicen el primer pago o el gradiente ingresado.");
    }
    v.A1 ??= A1;
    v.G ??= G;
    addStep(steps, {
      ruleId: "revenue", title: "Transformar ingresos en depósitos",
      explanation: "Cada depósito es el ingreso del periodo multiplicado por la fracción ahorrada.",
      formula: "X_t=u[p_1+(t-1)\\Delta p]s", rearrangement: "A_1=up_1s,\\quad G=u\\Delta p\\,s",
      substitution: "A_1=" + mathNumber(units) + "\\cdot" + mathNumber(price) + "\\cdot" + mathNumber(saving)
        + ",\\quad G=" + mathNumber(units) + "\\cdot" + mathNumber(increment) + "\\cdot" + mathNumber(saving),
      inputs: ["unidades", "precio inicial", "incremento", "fracción ahorrada"], outputs: { A1, G },
    });
  }
  if (v.i === 0 && v.P !== undefined && v.F !== undefined && !close(v.P, v.F, absolute)) {
    return stop("inconsistent", "zero-rate", "A tasa cero los valores presente y futuro deben coincidir.");
  }
  if (v.i === undefined && v.P !== undefined && v.P !== 0 && v.F === v.P) {
    v.i = 0;
    addStep(steps, {
      ruleId: "equal-present-future", title: "Deducir la tasa cero",
      explanation: "Como n es positivo y el valor presente es distinto de cero, un factor de capitalización unitario exige tasa cero.",
      formula: "F=P(1+i)^n", rearrangement: "F/P=1\\Rightarrow i=0",
      substitution: substitution({ P: v.P, F: v.F }), inputs: ["P", "F"], outputs: { i: 0 },
    });
  }
  if (v.G === undefined && v.n !== undefined && v.n > 1 && v.A1 !== undefined && v.Ae === v.A1) {
    v.G = 0;
    addStep(steps, {
      ruleId: "equal-first-equivalent", title: "Deducir que la serie es uniforme",
      explanation: "Con más de un pago, el factor del gradiente es positivo para cualquier tasa admisible.",
      formula: "Ae=A_1+G(A/G)", rearrangement: "G=(Ae-A_1)/(A/G)",
      substitution: substitution({ A1: v.A1, Ae: v.Ae, n: v.n }), inputs: ["A1", "Ae", "n"], outputs: { G: 0 },
    });
  }
  const initial = analyze(v, input.payments, absolute, advance);
  if (initial.limited) return stop("search_limit", "overflow", "Los datos superan el rango numérico representable.");
  if (initial.conflicts.length) return stop("inconsistent", "constraints", "Restricciones incompatibles: " + initial.conflicts.join(", ") + ".");
  explainLinear(v, initial, steps, advance);
  const before = initial.values;
  let current = { ...before };
  const numerical: Values = {};

  // Both rearrangements must pass the original equation before accepting an integer.
  if (current.n === undefined) {
    const { A1, G, Xn, P, F, i } = current;
    let estimate: number | undefined;
    let key: "Xn" | "F" = "Xn";
    if (A1 !== undefined && G !== undefined && G !== 0 && Xn !== undefined) {
      estimate = (Xn - A1) / G + 1;
    } else if (P !== undefined && F !== undefined && P !== 0 && i !== undefined && i !== 0 && F / P > 0) {
      estimate = Math.log(F / P) / Math.log1p(i);
      key = "F";
    }
    if (estimate !== undefined) {
      const n = Math.round(estimate);
      if (!Number.isFinite(estimate) || n > limits.periods[1]) {
        return stop("search_limit", "period-domain", "El plazo deducido está fuera del dominio de 1 a 600 pagos.", current);
      }
      const passes = n >= 1 && (key === "Xn" ? close(Xn!, A1! + (n - 1) * G!, absolute) : close(F!, P! * (1 + i!) ** n, absolute));
      if (!passes) {
        result.alternatives = discreteAlternatives(current, input, key, [...new Set([Math.floor(estimate), Math.ceil(estimate)])]);
        return stop("inconsistent", "non-integer-term", "El plazo algebraico (" + estimate.toPrecision(8) + ") no corresponde a una cantidad válida de pagos.", current);
      }
      current.n = n;
      addStep(steps, {
        ruleId: key === "Xn" ? "arithmetic-term" : "logarithmic-term", title: "Deducir el número de pagos",
        explanation: "Se comprueba el entero deducido en la ecuación original.",
        formula: key === "Xn" ? "X_n=A_1+(n-1)G" : "F=P(1+i)^n",
        rearrangement: key === "Xn" ? "n=1+(X_n-A_1)/G" : "n=\\ln(F/P)/\\ln(1+i)",
        substitution: substitution(current), inputs: key === "Xn" ? ["A1", "G", "Xn"] : ["P", "F", "i"], outputs: { n },
      });
    }
  }
  if (current.i === undefined && current.n !== undefined && current.P !== undefined && current.F !== undefined && current.P !== 0) {
    const ratio = current.F / current.P;
    const i = Math.expm1(Math.log(ratio) / current.n);
    if (!Number.isFinite(i) || i <= -1) return stop("inconsistent", "equivalence-sign", "P y F deben conservar el signo.", current);
    current.i = i;
    addStep(steps, {
      ruleId: "equivalence-rate", title: "Despejar la tasa por equivalencia",
      explanation: "La razón entre el valor futuro y el presente es un factor de capitalización positivo.",
      formula: "F=P(1+i)^n", rearrangement: "i=\\exp(\\ln(F/P)/n)-1",
      substitution: substitution(current), inputs: ["P", "F", "n"], outputs: { i },
    });
  }
  const deterministic = analyze(current, input.payments, absolute, advance);
  if (deterministic.limited) return stop("search_limit", "overflow", "Los factores exceden el rango numérico representable.", current);
  if (deterministic.conflicts.length) return stop("inconsistent", "constraints", "Restricciones incompatibles: " + deterministic.conflicts.join(", ") + ".", current);
  explainLinear(current, deterministic, steps, advance);
  current = deterministic.values;
  const solutions: { values: Values; input: Values; root?: Root }[] = [];
  const neighbors: SolveResponse["alternatives"] = [];
  let searched = false;
  let unconstrainedTerm = 0;
  const hasFinance = financial.some(key => v[key] !== undefined);
  const hasTermConstraint = v.S !== undefined || v.Xn !== undefined || hasFinance;
  const boundedSearch = current.n === undefined && hasTermConstraint
    || current.i === undefined && current.n !== undefined && hasFinance;
  if (boundedSearch) {
    const min = Math.max(1, ...input.payments.map(payment => payment.t));
    const ns = current.n === undefined
      ? Array.from({ length: limits.periods[1] - min + 1 }, (_, j) => j + min)
      : [current.n];
    for (const n of ns) {
      const trial = { ...current, n };
      if (current.i !== undefined || !hasFinance) {
        const candidate = analyze(trial, input.payments, absolute, advance);
        if (candidate.limited) continue;
        if (!candidate.conflicts.length) solutions.push({ values: candidate.values, input: trial });
        else {
          searched = true;
          const { residual } = candidate;
          if (residual && Number.isFinite(residual.computed) && current.n === undefined) {
            neighbors.push(...discreteAlternatives(current, input, residual.key as keyof Values, [n]));
          }
        }
      } else {
        if (analyze(trial, input.payments, absolute, advance).conflicts.length) { searched = true; continue; }
        const rates = searchRates(trial, input.payments, absolute, current.n === undefined ? 96 : 384, advance);
        searched ||= rates.informative;
        if (!rates.informative) {
          unconstrainedTerm++;
          const branch = analyze(trial, input.payments, absolute, advance);
          solutions.push({ values: branch.values, input: trial });
        }
        for (const root of rates.roots) {
          const parameters = { ...trial, i: root.i };
          solutions.push({ values: analyze(parameters, input.payments, absolute, advance).values, input: parameters, root });
        }
      }
    }
    const chosen = solutions.length === 1 && (current.n !== undefined || searched) ? solutions[0] : undefined;
    if (chosen) {
      for (const key of ["n", "i"] as const) {
        if (current[key] === undefined && chosen.input[key] !== undefined) numerical[key] = chosen.input[key];
      }
      if (Object.keys(numerical).length) {
        const root = chosen.root;
        addStep(steps, {
          ruleId: root ? "search-rate" : "search-term",
          title: root ? "Buscar una tasa compatible" : "Buscar un plazo entero",
          explanation: root
            ? "Se explora la tasa entre −95 % y 1 000 %. Se refina por " + (root.tangent ? "mínimo local del residual" : "bisección en los cambios de signo") + " y se comprueban todas las restricciones."
            : "Se prueban los periodos enteros entre el último pago conocido y 600. Cada candidato pasa por todas las restricciones.",
          formula: "r=V_{\\mathrm{calculado}}-V_{\\mathrm{conocido}}", rearrangement: "r=0",
          substitution: substitution(numerical), inputs: Object.keys(current), outputs: numerical,
          method: root ? { interval: root.interval, iterations: root.iterations, tolerance: 1e-13 }
            : { interval: [min, limits.periods[1]], iterations: ns.length, tolerance: absolute + 1e-8 },
        });
      }
      explainLinear(chosen.input, analyze(chosen.input, input.payments, absolute, advance), steps, advance);
      current = chosen.values;
    } else if (solutions.length > 1 && searched) {
      const unified: Values = { ...current };
      for (const key of variables) {
        const first = solutions[0]!.values[key];
        if (first !== undefined && solutions.every(candidate => candidate.values[key] !== undefined && close(first, candidate.values[key]!))) {
          unified[key] ??= first;
        }
      }
      current = unified;
      result.alternatives = solutions.slice(0, 24).map(candidate => ({ values: candidate.values }));
      warnings.push({
        code: "alternatives", severity: "warning",
        message: "Se encontraron " + solutions.length + " ramas compatibles en el dominio explorado."
          + (unconstrainedTerm ? " Algunas admiten una tasa indeterminada." : "")
          + (solutions.length > 24 ? " Se muestran las primeras 24." : ""),
      });
      const root = solutions.find(candidate => candidate.root)?.root;
      if (root) addStep(steps, {
        ruleId: "multiple-rates", title: "Contrastar raíces y plazos",
        explanation: "La exploración de −95 % a 1 000 % refina cruces por bisección y extremos por minimización local.",
        formula: "r(i)=V(i)-V_{\\mathrm{conocido}}", rearrangement: "r(i)=0",
        substitution: solutions.slice(0, 6).map(candidate => substitution({ n: candidate.values.n!, ...(candidate.root ? { i: candidate.root.i } : {}) })).join("\\quad;\\quad "),
        inputs: Object.keys(current), outputs: {},
        method: { interval: root.interval, iterations: root.iterations, tolerance: 1e-13 },
      });
      result.status = input.target !== "all" && current[input.target] !== undefined ? "solved" : "multiple";
      return finishSimple(result, current, numerical, absolute, advance);
    } else if (searched && solutions.length === 0) {
      const ranked = neighbors.sort((a, b) => Math.abs(a.residual!) - Math.abs(b.residual!));
      const below = ranked.find(item => item.residual! < 0);
      const above = ranked.find(item => item.residual! > 0);
      result.alternatives = [below, above].filter(item => item !== undefined).sort((a, b) => a.values.n! - b.values.n!);
      addStep(steps, {
        ruleId: "bounded-search", title: "Verificar candidatos en el dominio de búsqueda",
        explanation: "Se descartaron los candidatos cuyos valores calculados no coinciden con todas las restricciones.",
        formula: "r=V_{\\mathrm{calculado}}-V_{\\mathrm{conocido}}", rearrangement: "r=0",
        substitution: result.alternatives.map(item => "n=" + item.values.n + ",\\;r=" + mathNumber(item.residual!)).join("\\quad "),
        inputs: Object.keys(current), outputs: {},
        ...(current.i !== undefined ? { method: { interval: [min, limits.periods[1]] as [number, number], iterations: ns.length, tolerance: absolute + 1e-8 } } : {}),
      });
      return stop("search_limit", "bounded-search", "Sin coincidencia dentro del dominio explorado. Las alternativas aproximadas muestran el residual frente al dato ingresado.", current);
    }
  }
  const targetSolved = input.target === "all" ? variables.every(key => current[key] !== undefined) : current[input.target] !== undefined;
  result.status = targetSolved ? "solved" : Object.keys(current).some(key => result.known[key as keyof Values] === undefined) ? "partial" : "insufficient";
  if (!targetSolved) warnings.push({
    code: "missing-independent-data", severity: "info",
    message: "Para determinar más variables, prueba A1, G, i y n, o bien dos pagos distintos junto con i y n. P, F y Ae describen una misma equivalencia cuando i y n son fijos.",
  });
  if (current.i !== undefined && input.rate === undefined && v.i === undefined && numerical.i !== undefined) {
    warnings.push({ code: "rate-domain", severity: "info", message: "La búsqueda de tasas es acotada y una malla finita puede omitir raíces muy próximas." });
  }
  return finishSimple(result, current, numerical, absolute, advance);
}

function finishSimple(result: SolveResponse, values: Values, numerical: Values, absolute: number, advance: boolean) {
  const { A1, G, n, i } = values;
  if (A1 !== undefined && n !== undefined && (G !== undefined || n === 1)) {
    const series = Array.from({ length: n }, (_, j) => A1 + j * (G ?? 0));
    const payments = advance ? [...series, 0] : [0, ...series];
    const rows = discountedFlows(payments, i, n);
    if (rows.some(row => Object.values(row).some(value => value !== null && !Number.isFinite(value)))) {
      result.status = "search_limit";
      result.warnings.push({ code: "overflow", severity: "warning", message: "La tabla excede el rango representable." });
    } else {
      result.cashFlows = rows;
      const final = rows.at(-1)!;
      const independent = (label: string, expected: number | undefined, actual: number) => {
        if (expected === undefined || !Number.isFinite(actual)) return;
        const tol = tolerance(expected, actual, absolute);
        result.verification.push({ label, expected, actual, tolerance: tol, passed: Math.abs(expected-actual) <= tol });
      };
      independent("S por suma de pagos", values.S, series.reduce((a,b) => a+b,0));
      independent("Último pago frente al calendario", values.Xn, series.at(-1)!);
      if (i !== undefined) {
        independent("F descontado frente a P", values.P, (values.F ?? NaN)/(1+i)**n);
        const unitPresent = rows.reduce((sum,row) => sum + (row.t >= (advance ? 0 : 1) && row.t < (advance ? n : n+1) ? (1+i)**(-row.t) : 0),0);
        independent("Anualidad equivalente frente a sumatoria", values.Ae, (final.presentAccumulated ?? NaN)/unitPresent);
      }
      for (const [key, actual] of [["P", final.presentAccumulated], ["F", final.futureAccumulated]] as const) {
        const expected = values[key];
        if (actual === null || expected === undefined) continue;
        const tol = tolerance(expected, actual, absolute);
        const passed = Math.abs(expected - actual) <= tol;
        result.verification.push({ label: key + " por factores frente a sumatoria", expected, actual, tolerance: tol, passed });
        if (!passed) {
          result.warnings.push({ code: "verification", severity: "warning", message: "La verificación por sumatoria discrepa en " + key + "." });
          result.status = "search_limit";
        }
      }
    }
  }
  return finalize(result, values, numerical);
}

function solveCore(input: unknown): SolveResponse {
  const result: SolveResponse = {
    status: "insufficient", known: {}, derived: {}, missing: [...variables], provenance: {}, steps: [],
    cashFlows: [], metrics: {}, warnings: [], alternatives: [], verification: [], limits,
  };
  const parsed = solveRequestSchema.safeParse(input);
  if (!parsed.success) {
    result.status = "invalid";
    result.warnings = parsed.error.issues.map(issue => ({ code: "validation", severity: "error", message: issue.path.join(".") + " · " + issue.message }));
    return result;
  }
  const request = parsed.data;
  const v: Values = {};
  for (const key of variables) {
    const value = request.known[key];
    if (value != null) v[key] = value;
  }
  result.known = { ...v };
  if (request.rate && request.paymentPeriod) {
    const rate = request.rate;
    const i = effectiveRate(rate, request.paymentPeriod, request.paymentMonths);
    if (!Number.isFinite(i) || i <= -1 || (v.i !== undefined && !close(v.i, i))) {
      result.status = Number.isFinite(i) && i > -1 ? "inconsistent" : "invalid";
      result.warnings.push({ code: "rate", severity: "error", message: "La tasa cotizada no es convertible o contradice la tasa efectiva ingresada." });
      return finalize(result, v);
    }
    v.i ??= i;
    const ratio = (request.paymentPeriod === "custom" ? request.paymentMonths! : periods[request.paymentPeriod]) / (rate.period === "custom" ? rate.months! : periods[rate.period]);
    const m = rate.kind === "nominal" ? rate.compounds! : 1;
    addStep(result.steps, {
      ruleId: "rate", title: "Convertir la tasa a la frecuencia de pago",
      explanation: "Se iguala la capitalización compuesta para la duración de un pago.",
      formula: rate.kind === "continuous" ? "i=\\exp(r\\,d)-1" : "i=(1+j/m)^{md}-1",
      rearrangement: "d=\\frac{\\text{meses por pago}}{\\text{meses de cotización}}",
      substitution: (rate.kind === "continuous" ? "r=" : "j=") + mathNumber(rate.value) + ",\\quad d=" + mathNumber(ratio) + ",\\quad m=" + m,
      inputs: ["tasa original", "periodo de cotización", "frecuencia de pago"], outputs: { i },
    });
  }
  return request.mode === "simple"
    ? solveSimple(request, v, result)
    : finalize(result, solveScheduled(request, v, result));
}

export function solve(input: unknown): SolveResponse {
  const result = solveCore(input);
  const parsed = solveRequestSchema.safeParse(input);
  return parsed.success ? assist(parsed.data, result) : result;
}
