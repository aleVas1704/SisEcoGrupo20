import { variables, type SolveRequest, type SolveResponse, type VariableKey } from "@ecoseries/contracts";
import { analyze } from "./linear.ts";

// Structural closure uses the actual linear rank evaluator. Numerical inverse routes
// remain conditional: neither uniqueness nor existence can precede the new datum.
export function assist(input: SolveRequest, result: SolveResponse): SolveResponse {
  result.trace = {};
  for (const key of variables) {
    const step = result.steps.find(item => item.outputs[key] !== undefined);
    const value = result.metrics[key];
    result.trace[key] = {
      state: result.status === "inconsistent" && result.known[key] !== undefined ? "Contradictoria"
        : result.known[key] !== undefined ? "Ingresada por el usuario"
        : value !== undefined ? step?.method ? "Calculada mediante un método numérico" : step?.ruleId.includes("restriction") ? "Calculada mediante una ecuación" : "Deducida mediante una regla"
        : result.status === "multiple" ? "Ambigua" : input.target === key ? "Pendiente" : "Sin ingresar",
      inputs: step?.inputs ?? [], ...(value === undefined ? {} : { value }),
      ...(step ? { step: step.number, ruleId: step.ruleId, formula: step.formula } : {}),
    };
  }
  result.assistance = [];
  if (input.mode !== "simple" || ["inconsistent", "invalid", "solved"].includes(result.status)) return result;
  const available = { ...result.known, ...result.derived };
  const absent = variables.filter(key => available[key] === undefined && key !== input.target);
  const target = input.target === "all" ? variables : [input.target];
  const suggestions = result.assistance;
  for (let mask = 1; mask < 2 ** absent.length; mask++) {
    const fields = absent.filter((_, index) => mask & (1 << index));
    if (fields.length > 4 || suggestions.some(item => item.fields.every(key => fields.includes(key)))) continue;
    const known = new Set<VariableKey>([...Object.keys(available) as VariableKey[], ...fields]);
    let conditional = false;
    for (let round = 0; round < 4; round++) {
      {
        // Values only supply coefficients; contradictory trial RHS cannot affect rank.
        const trial = Object.fromEntries([...known].map(key => [key, available[key] ?? (key === "i" ? .1 : key === "n" ? 5 : 100)]));
        const rank = analyze(trial, input.payments, 0, input.timing === "advance");
        Object.keys(rank.values).forEach(key => known.add(key as VariableKey));
      }
      if (new Set(input.payments.map(p => p.t)).size >= 2) { known.add("A1"); known.add("G"); }
      if (known.has("A1") && known.has("G") && known.has("n")) { known.add("S"); known.add("Xn"); }
      if (known.has("A1") && known.has("G") && known.has("Xn") && available.G !== 0) { known.add("n"); conditional = true; }
      if (known.has("A1") && known.has("G") && known.has("S") && !(available.A1 === 0 && available.G === 0)) { known.add("n"); conditional = true; }
      if (known.has("P") && known.has("F") && known.has("i") && available.i !== 0 && available.P !== 0 && available.F !== 0) { known.add("n"); conditional = true; }
      if (known.has("n") && known.has("P") && known.has("F") && available.P !== 0 && available.F !== 0) { known.add("i"); conditional = true; }
      if (known.has("A1") && known.has("G") && known.has("n") && ["P", "F", "Ae"].some(key => known.has(key as VariableKey))) {
        if (!known.has("i") && !(available.A1 === 0 && available.G === 0) && !(available.G === 0 && !known.has("P") && !known.has("F")) && available.n !== 1) {
          known.add("i"); conditional = true;
        }
      }
    }
    if (target.every(key => known.has(key))) suggestions.push({ fields, conditional,
      reason: conditional ? "Permite plantear una inversión. Se comprobarán rango, restricciones y posibles soluciones múltiples." : "Completa un conjunto de restricciones independientes para el objetivo." });
  }
  result.assistance = suggestions.filter(item => !suggestions.some(other => other.fields.length < item.fields.length && other.fields.every(key => item.fields.includes(key)))).sort((a,b) => a.fields.length-b.fields.length).slice(0, 8);
  return result;
}
