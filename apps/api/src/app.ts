import express, { type ErrorRequestHandler } from "express";
import { batchRequestSchema, healthResponseSchema, solveRequestSchema, solveResponseSchema } from "@ecoseries/contracts";
import { dictionary, exercises, formulas } from "@ecoseries/catalog";
import { solve } from "@ecoseries/engine";

export const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "100kb" }));
app.use("/api", (_request, response, next) => {
  response.setHeader("Cache-Control", "no-store");
  next();
});

app.get("/api/health", (_request, response) => {
  const payload = healthResponseSchema.parse({
    status: "ok",
    service: "api",
    timestamp: new Date().toISOString(),
  });
  response.json(payload);
});

app.get("/api/exercises", (_request, response) => {
  response.json(exercises.map(({ input: _input, variants: _variants, ...summary }) => summary));
});
app.get("/api/exercises/:id", (request, response) => {
  const exercise = exercises.find(item => item.id === request.params.id);
  if (!exercise) { response.status(404).json({ error: "Ejercicio no encontrado." }); return; }
  response.json(exercise);
});
app.get("/api/dictionary", (_request, response) => { response.json(dictionary); });
app.get("/api/formulas", (_request, response) => { response.json(formulas); });

app.post("/api/solve/batch", (request, response) => {
  const parsed = batchRequestSchema.safeParse(request.body);
  if (!parsed.success) { response.status(422).json({ error: "Se admiten hasta 40 escenarios con tasa y plazo explícitos.", issues: parsed.error.issues }); return; }
  response.json({ results: parsed.data.inputs.map(input => solveResponseSchema.parse(solve(input))) });
});
app.post("/api/solve", (request, response) => {
  if (!request.is("application/json")) {
    response.status(415).json({ error: "Envía los datos en formato JSON." });
    return;
  }
  const parsed = solveRequestSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(422).json({ error: "Revisa los datos ingresados.", issues: parsed.error.issues });
    return;
  }
  const solved = solve(parsed.data);
  response.status(solved.status === "invalid" ? 422 : 200).json(solveResponseSchema.parse(solved));
});

app.use("/api", (_request, response) => { response.status(404).json({ error: "Ruta de API no encontrada." }); });
const errorHandler: ErrorRequestHandler = (error: unknown, _request, response, next) => {
  if (response.headersSent) { next(error); return; }
  const type = typeof error === "object" && error !== null && "type" in error ? error.type : undefined;
  if (type === "entity.parse.failed") { response.status(400).json({ error: "El JSON no es válido." }); return; }
  if (type === "entity.too.large") { response.status(413).json({ error: "La solicitud excede los 100 KB." }); return; }
  response.status(500).json({ error: "No se pudo completar la operación." });
};
app.use(errorHandler);
