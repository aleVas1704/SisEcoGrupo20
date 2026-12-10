import { z } from "zod";

export const healthResponseSchema = z.object({
  status: z.literal("ok"),
  service: z.literal("api"),
  timestamp: z.string().datetime(),
});

export type HealthResponse = z.infer<typeof healthResponseSchema>;

export const variables = ["A1", "G", "i", "n", "P", "F", "Ae", "Xn", "S"] as const;
export const variableSchema = z.enum(variables);
export type VariableKey = z.infer<typeof variableSchema>;
export type Values = Partial<Record<VariableKey, number>>;

export const MAX_PERIOD = 600;
export const ENGINE_VERSION = "0.2.0";
const amount = z.number().finite().min(-1e15).max(1e15);
const time = z.number().int().min(0).max(MAX_PERIOD);
const count = time.min(1);
const known = z.object({
  A1: amount.nullish(), G: amount.nullish(), i: z.number().finite().gt(-1).max(100).nullish(),
  n: count.nullish(), P: amount.nullish(), F: amount.nullish(), Ae: amount.nullish(),
  Xn: amount.nullish(), S: amount.nullish(),
}).strict();
export const periods = { month: 1, bimonth: 2, quarter: 3, fourMonth: 4, semester: 6, year: 12, custom: 0 } as const;
const period = z.enum(["month", "bimonth", "quarter", "fourMonth", "semester", "year", "custom"]);
const rateSchema = z.object({
  kind: z.enum(["effective", "nominal", "continuous"]),
  value: z.number().finite().min(-100).max(100),
  period,
  months: z.number().finite().positive().max(1200).optional(),
  compounds: z.number().int().min(1).max(365).optional(),
}).strict().refine(rate => rate.kind !== "nominal" || rate.compounds !== undefined, "Indica las capitalizaciones por periodo de cotización.");
const segment = z.object({ start: time, count, A1: amount, G: amount }).strict();
const payment = z.object({ t: count, value: amount }).strict();
const base = z.object({
  known: known.default({}),
  payments: z.array(payment).max(MAX_PERIOD).default([]),
  target: z.union([variableSchema, z.literal("all")]).default("all"),
  rate: rateSchema.optional(),
  paymentPeriod: period.optional(),
  paymentMonths: z.number().finite().positive().max(1200).optional(),
  amountTolerance: z.number().min(0).max(0.5).optional(),
});
export const solveRequestSchema = z.discriminatedUnion("mode", [
  base.extend({
    mode: z.literal("simple"),
    timing: z.enum(["end", "advance"]).optional(),
    revenue: z.object({ units: amount.nonnegative(), price: amount, increment: amount, saving: z.number().min(0).max(1) }).strict().optional(),
  }).strict(),
  base.extend({
    mode: z.literal("segmented"), segments: z.array(segment).min(1).max(100),
    horizon: time, focal: time,
  }).strict(),
  base.extend({
    mode: z.literal("loan"),
    loan: z.object({
      principal: amount.positive(), term: count, adjustments: z.array(segment).max(100),
      settlement: z.object({ t: count, timing: z.enum(["before", "after"]) }).strict().optional(),
    }).strict(),
  }).strict(),
]).superRefine((input, context) => {
  if (input.paymentPeriod === "custom" && !input.paymentMonths) context.addIssue({ code: "custom", path: ["paymentMonths"], message: "Indica la duración de cada pago en meses." });
  if (input.rate?.period === "custom" && !input.rate.months) context.addIssue({ code: "custom", path: ["rate", "months"], message: "Indica la duración de cotización en meses." });
  if (input.rate && !input.paymentPeriod) {
    context.addIssue({ code: "custom", path: ["paymentPeriod"], message: "Indica la frecuencia de los pagos para convertir la tasa." });
  }
});
export type SolveRequest = z.output<typeof solveRequestSchema>;
export type SolveInput = z.input<typeof solveRequestSchema>;
export const batchRequestSchema = z.object({ inputs: z.array(solveRequestSchema).min(1).max(40) }).strict().refine(
  batch => batch.inputs.every(input => (input.known.i != null || input.rate) && (input.mode !== "simple" || input.known.n != null)),
  "Los lotes necesitan tasa y plazo explícitos para limitar el coste numérico.",
);
export type RateDefinition = z.infer<typeof rateSchema>;
export type PaymentPeriod = z.infer<typeof period>;
export type CashFlowSegment = z.infer<typeof segment>;

export interface SolutionStep {
  number: number;
  ruleId: string;
  title: string;
  explanation: string;
  formula: string;
  rearrangement: string;
  substitution: string;
  inputs: string[];
  outputs: Values;
  method?: { interval: [number, number]; iterations: number; tolerance: number };
}
export interface CashFlow {
  t: number;
  payment: number;
  discount: number | null;
  present: number | null;
  presentAccumulated: number | null;
  future: number | null;
  futureAccumulated: number | null;
  opening?: number;
  interest?: number;
  amortization?: number;
  closing?: number;
}
export interface Diagnostic { code: string; message: string; severity: "info" | "warning" | "error" }
export interface SolveResponse {
  assistance?: { fields: VariableKey[]; reason: string; conditional: boolean }[];
  trace?: Partial<Record<VariableKey, { state: string; step?: number; ruleId?: string; formula?: string; inputs: string[]; value?: number }>>;
  status: "solved" | "partial" | "insufficient" | "inconsistent" | "multiple" | "invalid" | "search_limit";
  known: Values;
  derived: Values;
  missing: VariableKey[];
  provenance: Partial<Record<VariableKey, "input" | "rule" | "numerical">>;
  steps: SolutionStep[];
  cashFlows: CashFlow[];
  metrics: Values & { focal?: number; focalValue?: number; installment?: number; settlement?: number; excess?: number; interest?: number };
  warnings: Diagnostic[];
  alternatives: { values: Values; residual?: number; approximate?: boolean }[];
  verification: { label: string; expected: number; actual: number; tolerance: number; passed: boolean }[];
  limits: { periods: [number, number]; rates: [number, number] };
}

const scalar = z.number().finite();
const results = z.partialRecord(variableSchema, scalar);
const interval = z.tuple([scalar, scalar]);
export const solveResponseSchema = z.object({
  assistance: z.array(z.object({ fields: z.array(variableSchema), reason: z.string(), conditional: z.boolean() })).optional(),
  trace: z.partialRecord(variableSchema, z.object({ state: z.string(), step: scalar.optional(), ruleId: z.string().optional(), formula: z.string().optional(), inputs: z.array(z.string()), value: scalar.optional() })).optional(),
  status: z.enum(["solved", "partial", "insufficient", "inconsistent", "multiple", "invalid", "search_limit"]),
  known: results,
  derived: results,
  missing: z.array(variableSchema),
  provenance: z.partialRecord(variableSchema, z.enum(["input", "rule", "numerical"])),
  steps: z.array(z.object({
    number: scalar.int().positive(), ruleId: z.string(), title: z.string(), explanation: z.string(),
    formula: z.string(), rearrangement: z.string(), substitution: z.string(), inputs: z.array(z.string()), outputs: results,
    method: z.object({ interval, iterations: scalar.int().nonnegative(), tolerance: scalar.nonnegative() }).optional(),
  })),
  cashFlows: z.array(z.object({
    t: time, payment: scalar, discount: scalar.nullable(), present: scalar.nullable(), presentAccumulated: scalar.nullable(),
    future: scalar.nullable(), futureAccumulated: scalar.nullable(), opening: scalar.optional(),
    interest: scalar.optional(), amortization: scalar.optional(), closing: scalar.optional(),
  })),
  metrics: z.intersection(
    z.object(Object.fromEntries(variables.map(key => [key, scalar.optional()]))),
    z.object({ focal: time.optional(), focalValue: scalar.optional(), installment: scalar.optional(),
      settlement: scalar.optional(), excess: scalar.optional(), interest: scalar.optional() }),
  ),
  warnings: z.array(z.object({ code: z.string(), message: z.string(), severity: z.enum(["info", "warning", "error"]) })),
  alternatives: z.array(z.object({ values: results, residual: scalar.optional(), approximate: z.boolean().optional() })),
  verification: z.array(z.object({ label: z.string(), expected: scalar, actual: scalar, tolerance: scalar, passed: z.boolean() })),
  limits: z.object({ periods: interval, rates: interval }),
});
export interface Exercise {
  id: string;
  title: string;
  page: number;
  category: "Aplicación" | "Resuelto" | "Para clase";
  difficulty: "Básica" | "Intermedia" | "Avanzada";
  description: string;
  objectives: string[];
  notes: string[];
  input: SolveInput;
  variants?: { label: string; input: SolveInput }[];
}
export interface Formula { id: string; name: string; latex: string; note: string }
export interface DictionaryEntry {
  symbol: string; name: string; definition: string; unit: string;
  interpretation: string; formulas: string[]; example: string; mistake: string;
}
