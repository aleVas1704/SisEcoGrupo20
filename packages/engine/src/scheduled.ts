import type { CashFlowSegment, SolveRequest, SolveResponse, Values } from "@ecoseries/contracts";
import { addStep, close, discountedFlows, factors, mathNumber, substitution, tolerance } from "./math.ts";

type Scheduled = Exclude<SolveRequest, { mode: "simple" }>;

function combine(segments: CashFlowSegment[], horizon: number) {
  const schedule = Array<number>(horizon + 1).fill(0);
  for (const segment of segments) {
    if (segment.start + segment.count - 1 > horizon) return undefined;
    for (let j = 0; j < segment.count; j++) {
      const t = segment.start + j;
      schedule[t] = schedule[t]! + segment.A1 + j * segment.G;
    }
  }
  return schedule;
}

function segmentStep(result: SolveResponse, segments: CashFlowSegment[]) {
  addStep(result.steps, {
    ruleId: "combine-segments", title: "Ubicar y sumar los tramos",
    explanation: "Cada tramo comienza con su propio primer pago. Los importes coincidentes se suman con su signo.",
    formula: "C_t=\\sum_j X_{j,t}", rearrangement: "X_{j,t}=A_{1,j}+(t-s_j)G_j\\quad(s_j\\le t<s_j+n_j)",
    substitution: segments.slice(0, 8).map((segment, j) => "(s_" + (j + 1) + ",n_" + (j + 1) + ",A_{1," + (j + 1) + "},G_" + (j + 1) + ")=("
      + [segment.start, segment.count, segment.A1, segment.G].map(mathNumber).join(",") + ")").join("\\quad "),
    inputs: ["tramos"], outputs: {},
  });
}

export function solveScheduled(input: Scheduled, v: Values, result: SolveResponse): Values {
  const i = v.i;
  const warn = (status: SolveResponse["status"], code: string, message: string) => {
    result.status = status;
    result.warnings.push({ code, message, severity: status === "invalid" || status === "inconsistent" ? "error" : "warning" });
    return v;
  };
  if (input.payments.length || v.A1 !== undefined || v.G !== undefined || v.Xn !== undefined) {
    return warn("invalid", "mode-fields", "Usa tramos para definir pagos en este modo. Los parámetros A1, G, Xn y pagos individuales corresponden al modelo simple.");
  }
  const loan = input.mode === "loan" ? input.loan : undefined;
  const horizon = input.mode === "segmented" ? input.horizon : input.loan.settlement?.t ?? input.loan.term;
  const focal = input.mode === "segmented" ? input.focal : horizon;
  const segments = input.mode === "segmented" ? input.segments : input.loan.adjustments;
  if (loan && (horizon > loan.term || segments.some(segment => segment.start === 0))) {
    return warn("invalid", "loan-period", "La liquidación debe estar dentro del contrato y los ajustes empiezan a partir de la primera cuota.");
  }
  const combined = combine(segments, loan?.term ?? horizon);
  if (!combined) return warn("invalid", "segment-period", "Al menos un tramo termina después del horizonte permitido.");
  if (segments.length) segmentStep(result, segments);
  const payments = combined.slice(0, horizon + 1);
  const ledger: Record<number, { opening: number; interest: number; amortization: number; closing: number }> = {};
  if (loan) {
    if (i === undefined) return warn("insufficient", "loan-rate", "Indica la tasa efectiva por pago o una tasa cotizada para calcular el préstamo.");
    const f = factors(i, loan.term);
    const installment = loan.principal / f.pa;
    if (!Number.isFinite(installment) || installment <= 0) return warn("search_limit", "loan-range", "La cuota contractual excede el rango numérico.");
    addStep(result.steps, {
      ruleId: "contract-installment", title: "Calcular la cuota contractual uniforme",
      explanation: "El valor presente de las cuotas uniformes es igual al capital prestado.",
      formula: "L=C(P/A,i,n)", rearrangement: "C=L/(P/A,i,n)",
      substitution: "C=" + mathNumber(loan.principal) + "/" + mathNumber(f.pa) + "=" + mathNumber(installment),
      inputs: ["capital", "plazo contractual", "i"], outputs: { Ae: installment },
    });
    payments[0] = loan.principal;
    let balance = loan.principal;
    let interestTotal = 0;
    let settlement = 0;
    let excess = 0;
    let negativePayment = false;
    for (let t = 1; t <= horizon; t++) {
      const opening = balance;
      const interest = opening * i;
      const beforePayment = opening + interest;
      const regular = installment + combined[t]!;
      let paid = regular;
      const timing = loan.settlement?.t === t ? loan.settlement.timing : undefined;
      if (timing) {
        const amountDue = beforePayment - (timing === "after" ? regular : 0);
        settlement = close(0, amountDue) ? 0 : Math.max(0, amountDue);
        excess = close(0, amountDue) ? 0 : Math.max(0, -amountDue);
        paid = settlement + (timing === "after" ? regular : 0);
        addStep(result.steps, {
          ruleId: "settlement-" + timing, title: timing === "after" ? "Liquidar después de la cuota" : "Liquidar antes de la cuota",
          explanation: timing === "after" ? "Se descuenta la cuota de la fecha y luego se liquida el saldo positivo."
            : "El pago de liquidación reemplaza la cuota de la fecha. Un saldo acreedor se informa como exceso.",
          formula: "B_t=B_{t-1}(1+i)-C_t", rearrangement: "\\mathrm{liquidacion}=\\max(0,B_{\\mathrm{exigible}})",
          substitution: "B_{\\mathrm{exigible}}=" + mathNumber(beforePayment)
            + (timing === "after" ? "-(" + mathNumber(regular) + ")" : "") + "=" + mathNumber(amountDue),
          inputs: ["saldo", "interés", "momento de liquidación"], outputs: {},
        });
      }
      negativePayment ||= paid < 0;
      balance = beforePayment - paid;
      interestTotal += interest;
      payments[t] = -paid;
      ledger[t] = { opening, interest, amortization: paid - interest, closing: balance };
    }
    if (!Object.values({ balance, interestTotal, installment, settlement, excess }).every(Number.isFinite)) {
      return warn("search_limit", "overflow", "El saldo del préstamo excede el rango representable.");
    }
    addStep(result.steps, {
      ruleId: "loan-ledger", title: "Reconciliar el saldo periodo a periodo",
      explanation: "La tabla muestra el saldo inicial, interés, amortización y saldo final. Un saldo acreedor se traslada con la misma tasa por equivalencia financiera.",
      formula: "I_t=iB_{t-1},\\quad B_t=B_{t-1}+I_t-C_t", rearrangement: "\\mathrm{Amort}_t=C_t-I_t",
      substitution: "B_0=" + mathNumber(loan.principal) + ",\\quad B_{" + horizon + "}=" + mathNumber(balance),
      inputs: ["capital", "cuotas efectivas", "i"], outputs: {},
    });
    if (negativePayment) result.warnings.push({ code: "negative-loan-payment", severity: "warning", message: "Un ajuste produce una cuota negativa. Comprueba si el contrato permite ese desembolso." });
    result.metrics = { installment, interest: interestTotal, settlement, excess: loan.settlement ? excess : Math.max(0, -balance) };
  }
  const rows = discountedFlows(payments, i, horizon).map(row => ({ ...row, ...ledger[row.t] }));
  const final = rows.at(-1)!;
  const S = payments.reduce((total, entry) => total + entry, 0);
  const P = final.presentAccumulated;
  const F = final.futureAccumulated;
  const focalValue = P === null || i === undefined ? undefined : P * Math.exp(focal * Math.log1p(i));
  const aeFactor = i !== undefined && horizon > 0 ? factors(i, horizon).pa : undefined;
  const Ae = loan ? result.metrics.installment : P !== null && aeFactor ? P / aeFactor : undefined;
  const calculated: Values = { n: horizon, S, ...(P === null ? {} : { P }), ...(F === null ? {} : { F }), ...(Ae === undefined ? {} : { Ae }) };
  if (rows.some(row => Object.values(row).some(value => value !== null && !Number.isFinite(value)))
    || (focalValue !== undefined && !Number.isFinite(focalValue)) || !Object.values(calculated).every(Number.isFinite)) {
    return warn("search_limit", "overflow", "La operación excede el rango representable.");
  }
  for (const key of ["n", "S", "P", "F", "Ae"] as const) {
    if (v[key] !== undefined && calculated[key] !== undefined && !close(v[key], calculated[key], input.amountTolerance)) {
      return warn("inconsistent", "schedule-conflict", "El valor ingresado de " + key + " contradice el calendario de pagos.");
    }
  }
  result.cashFlows = rows;
  result.metrics = { ...result.metrics, focal, ...(focalValue === undefined ? {} : { focalValue }) };
  if (i !== undefined && P !== null && F !== null) {
    const expected = P * Math.exp(horizon * Math.log1p(i));
    const scale = tolerance(expected, F) + 2e-10 * rows.reduce((sum, row) => sum + Math.abs(row.future ?? 0), 0);
    const passed = Math.abs(expected - F) <= scale;
    result.verification.push({ label: "Capitalización del valor presente frente a sumatoria futura", expected, actual: F, tolerance: scale, passed });
    addStep(result.steps, {
      ruleId: "focal-value", title: "Trasladar los pagos a la fecha focal",
      explanation: "Cada flujo se descuenta o capitaliza según la distancia que lo separa de la fecha focal.",
      formula: "V_f=\\sum_{t=0}^{N} C_t(1+i)^{f-t}", rearrangement: "V_f=P(1+i)^f",
      substitution: "f=" + focal + ",\\quad " + substitution({ ...calculated, i }),
      inputs: ["flujo", "i", "fecha focal"], outputs: calculated,
    });
    if (!passed) return warn("search_limit", "verification", "La verificación numérica excedió la tolerancia.");
  }
  const out = { ...calculated, ...v };
  result.status = (input.target === "all" && i !== undefined
    || input.target !== "all" && out[input.target] !== undefined) ? "solved" : "partial";
  if (i === undefined) result.warnings.push({ code: "missing-rate", severity: "info", message: "Indica una tasa para calcular las equivalencias y el valor focal." });
  return out;
}
