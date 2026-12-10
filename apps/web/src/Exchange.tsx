import { useState } from "react";
import { Alert, Button, Form } from "react-bootstrap";
import { solveRequestSchema, variables, type SolveInput, type SolveResponse, type VariableKey } from "@ecoseries/contracts";
import { ZodError } from "zod";
import { exerciseDraft, serialize, type Draft } from "./Calculator";
import { shareSchema } from "./storage";
import { extractStatement, parseTable, tableInput } from "./imports";
import { readWorkbook } from "./readWorkbook";
import { download, exportExcel, exportPdf, procedureText } from "./exports";

export default function Exchange({ draft, result, change }: { draft: Draft; result: SolveResponse | undefined; change: (draft: Draft) => void }) {
  const title = draft.title ?? "Ejercicio de Ingeniería Económica";
  const setTitle = (value: string) => change({ ...draft, title: value });
  const [text,setText] = useState(draft.statement ?? "");
  const [kind,setKind] = useState("statement"), [delimiter,setDelimiter] = useState("\t");
  const [preview,setPreview] = useState<{ input: SolveInput; message: string; title?: string; statement?: string }>();
  const [message,setMessage] = useState(""), [busy,setBusy] = useState(false);
  const [copyType,setCopyType] = useState("results");
  async function action(work: () => Promise<void>) { setBusy(true); setMessage(""); try { await work(); } catch (error) { setMessage(error instanceof ZodError ? "El archivo no cumple el formato de EcoSeries versión 1. Revisa los datos y la versión." : error instanceof SyntaxError ? "El texto no es JSON válido. Revisa su formato." : (error as Error).message); } finally { setBusy(false); } }
  function current() { const parsed=serialize(draft); if (!parsed.success) throw new Error("Revisa los datos antes de exportar."); return parsed.data; }
  function parse() {
    setPreview(undefined);
    if (kind === "statement") setPreview(extractStatement(text));
    else if (kind === "table") setPreview(parseTable(text,delimiter));
    else { const shared=shareSchema.parse(JSON.parse(text)); setPreview({ input: shared.input, title: shared.title, statement: shared.statement, message: "JSON válido, versión 1. Los resultados se recalcularán." }); }
  }
  return <div className="mt-3">
    <Form.Group controlId="exchange-title"><Form.Label>Título del informe</Form.Label><Form.Control value={title} maxLength={200} onChange={e => setTitle(e.target.value)} /></Form.Group>
    <div className="d-flex gap-2 flex-wrap my-3">
      <Button className="soft" disabled={busy} onClick={() => void action(async () => download(new Blob([JSON.stringify({ version:1,title,statement:draft.statement ?? "",input:current() },null,2)],{ type:"application/json" }),"EcoSeries.json"))}>Exportar JSON</Button>
      <Button className="soft" disabled={busy || !result} onClick={() => void action(async () => { if (result) await exportExcel(current(),result,title); })}>Exportar Excel</Button>
      <Button className="soft" disabled={busy || !result} onClick={() => void action(async () => { if (result) await exportPdf(current(),result,title,draft.statement ?? ""); })}>Exportar PDF</Button>
    </div>
    <div className="fields">
      <Form.Group controlId="copy-content"><Form.Label>Contenido para copiar</Form.Label><Form.Select value={copyType} onChange={e => setCopyType(e.target.value)}>
        <option value="results">Todos los resultados</option>{variables.map(key=><option key={key} value={key}>Resultado {key}</option>)}<option value="latex">Fórmulas LaTeX</option><option value="substitution">Fórmulas y sustituciones</option><option value="procedure">Procedimiento completo</option><option value="flows">Tabla de flujos</option><option value="json">Datos JSON</option>
      </Form.Select></Form.Group>
      <Button className="soft" disabled={busy || (!result && copyType !== "json")} onClick={() => void action(async () => {
        let content = JSON.stringify(current(),null,2);
        if (result && copyType !== "json") content = copyType === "procedure" ? procedureText(result) : copyType === "latex" ? result.steps.map(step => step.formula).join("\n") : copyType === "substitution" ? result.steps.map(step => step.formula+"\n"+step.substitution).join("\n\n") : copyType === "flows" ? "Periodo\tPago\tVP\tVF\n"+result.cashFlows.map(row => [row.t,row.payment,row.present,row.future].join("\t")).join("\n") : copyType === "results" ? Object.entries(result.metrics).map(([key,value]) => key+" = "+value).join("\n") : String(result.metrics[copyType as VariableKey] ?? "Pendiente");
        try { await navigator.clipboard.writeText(content); setMessage("Copiado al portapapeles."); } catch { throw new Error("El navegador no permitió copiar. Revisa el permiso del portapapeles o exporta el ejercicio."); }
      })}>Copiar contenido</Button>
    </div>
    <h4 className="mt-4">Importar con vista previa</h4>
    <Form.Select aria-label="Formato de importación" value={kind} onChange={e => { setKind(e.target.value); setPreview(undefined); }}><option value="statement">Enunciado</option><option value="table">Tabla de Excel o CSV</option><option value="json">Ejercicio JSON</option></Form.Select>
    {kind === "table" && <Form.Select aria-label="Separador de columnas" value={delimiter} onChange={e => { setDelimiter(e.target.value); setPreview(undefined); }}><option value={"\t"}>Tabulación · Excel o una columna</option><option value=";">Punto y coma</option><option value=",">Coma · usa punto decimal o comillas</option></Form.Select>}
    <Form.Control className="my-2" as="textarea" rows={5} aria-label="Contenido a importar" value={text} maxLength={100000} onChange={e => { setText(e.target.value); setPreview(undefined); }} />
    <Form.Control type="file" aria-label="Importar archivo CSV XLSX o JSON" accept=".csv,.xlsx,.json,.txt" disabled={busy} onChange={e => {
      const file=(e.target as HTMLInputElement).files?.[0]; if (!file) return;
      void action(async () => {
        setPreview(undefined); if (file.size > 2_000_000) throw new Error("El archivo excede el límite de 2 MB.");
        if (file.name.endsWith(".xlsx")) {
          setPreview(tableInput(await readWorkbook(await file.arrayBuffer()))); setKind("table");
        } else { setText(await file.text()); setKind(file.name.endsWith(".json") ? "json" : "table"); }
      });
    }} />
    <Button className="soft my-2" disabled={busy} onClick={() => void action(async () => parse())}>Revisar datos detectados</Button>
    {preview && <Alert variant="info"><p>{preview.message}</p><pre className="import-preview">{JSON.stringify(preview.input,null,2)}</pre><Button className="primary" onClick={() => { const validated=solveRequestSchema.safeParse(preview.input); if (!validated.success) { setMessage("Revisa los datos detectados. No se cargaron valores inválidos."); return; } change({ ...exerciseDraft(validated.data), title: preview.title ?? title, statement: preview.statement ?? (kind === "statement" ? text.slice(0,10000) : "") }); setPreview(undefined); setMessage("Datos cargados. Puedes completar o corregir el formulario."); }}>Confirmar importación</Button></Alert>}
    {busy && <p role="status">Procesando…</p>}{message && <Alert variant="info" role="status">{message}</Alert>}
  </div>;
}
