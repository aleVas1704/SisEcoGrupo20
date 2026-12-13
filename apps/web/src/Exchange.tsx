import { useState } from "react";
import { Alert, Button, Form } from "react-bootstrap";
import type { SolveResponse } from "@ecoseries/contracts";
import { ZodError } from "zod";
import { serialize, type Draft } from "./Calculator";
import { exportPdf } from "./exports";

export default function Exchange({ draft, result, change }: { draft: Draft; result: SolveResponse | undefined; change: (draft: Draft) => void }) {
  const title = draft.title ?? "Ejercicio de Ingeniería Económica";
  const setTitle = (value: string) => change({ ...draft, title: value });
  const [message,setMessage] = useState(""), [busy,setBusy] = useState(false);
  async function action(work: () => Promise<void>) { setBusy(true); setMessage(""); try { await work(); } catch (error) { setMessage(error instanceof ZodError ? "El archivo no cumple el formato de SisEco versión 1. Revisa los datos y la versión." : error instanceof SyntaxError ? "El texto no es JSON válido. Revisa su formato." : (error as Error).message); } finally { setBusy(false); } }
  function current() { const parsed=serialize(draft); if (!parsed.success) throw new Error("Revisa los datos antes de exportar."); return parsed.data; }
  return <div className="exercise-export">
    <Form.Group controlId="exchange-title"><Form.Label style={{ color: "#F5EEDB" }}>Título del informe</Form.Label><Form.Control style={{ color: "#F5EEDB" }} value={title} maxLength={200} onChange={e => setTitle(e.target.value)} /></Form.Group>
    <div className="exercise-export-actions">
      <Button className="soft" style={{ color: "#F5EEDB" }} disabled={busy || !result} onClick={() => void action(async () => { if (result) await exportPdf(current(),result,title,draft.statement ?? ""); })}>Exportar PDF</Button>
    </div>
    {busy && <p role="status">Procesando…</p>}{message && <Alert variant="info" role="status">{message}</Alert>}
  </div>;
}
