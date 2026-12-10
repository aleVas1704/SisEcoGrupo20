import Dexie, { type Table } from "dexie";
import { z } from "zod";
import { solveRequestSchema } from "@ecoseries/contracts";
import type { Draft } from "./Calculator";

const raw = z.record(z.string(), z.string());
export const draftSchema = z.object({
  title: z.string().max(200).optional(), statement: z.string().max(10000).optional(),
  mode: z.enum(["simple", "segmented", "loan"]), timing: z.enum(["end", "advance"]),
  target: z.enum(["all", "A1", "G", "i", "n", "P", "F", "Ae", "Xn", "S"]),
  paymentPeriod: z.enum(["", "month", "bimonth", "quarter", "fourMonth", "semester", "year", "custom"]),
  paymentMonths: z.string().optional(),
  known: raw, payments: z.array(z.object({ id: z.string(), t: z.string(), value: z.string() })).max(600),
  segments: z.array(z.object({ id: z.string(), start: z.string(), count: z.string(), A1: z.string(), G: z.string() })).max(100),
  rate: raw, revenue: raw, schedule: raw, loan: raw, amountTolerance: z.number().optional(),
});
export const shareSchema = z.object({ version: z.literal(1), title: z.string().max(200), statement: z.string().max(10000).default(""), input: solveRequestSchema });
export interface SavedExercise { id: string; version: 1; title: string; updated: number; favorite: number; draft: Draft; advanced: boolean }
class Database extends Dexie {
  exercises!: Table<SavedExercise, string>;
  constructor() { super("ecoseries-local"); this.version(1).stores({ exercises: "id,updated,favorite,title" }); }
}
export const db = new Database();
export const validateSaved = (value: SavedExercise) => {
  if (value.version !== 1) throw new Error("La versión guardada no es compatible.");
  return draftSchema.parse(value.draft) as Draft;
};
export function preference(key: string, fallback: string) {
  try { return localStorage.getItem("ecoseries.v1." + key) ?? fallback; } catch { return fallback; }
}
export function savePreference(key: string, value: string) {
  try { localStorage.setItem("ecoseries.v1." + key, value); } catch { /* Exercises use IndexedDB and report their own errors. */ }
}
