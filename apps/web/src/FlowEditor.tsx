import { useState } from "react";
import { Alert, Button, Form, Modal } from "react-bootstrap";
import type { SolveResponse } from "@ecoseries/contracts";
import { type Draft } from "./Calculator";
import { parseNumber } from "./numbers";
import FlowCanvas from "./FlowCanvas";

export default function FlowEditor({ draft, result, change, theme }: { draft: Draft; result: SolveResponse | undefined; change: (draft: Draft) => void; theme: string }) {
  const [selected, setSelected] = useState<number>();
  const [time, setTime] = useState(""), [amount, setAmount] = useState("");
  const [error, setError] = useState("");
  const select = (t: number) => { setSelected(t); setTime(String(t)); setAmount(String(result?.cashFlows.find(row => row.t === t)?.payment ?? 0)); setError(""); };
  function save() {
    const t = parseNumber(time), value = parseNumber(amount);
    if (t === undefined || !Number.isInteger(t) || t < 0 || t > 600 || value === undefined || !Number.isFinite(value)) { setError("Indica un periodo entero de 0 a 600 y un importe válido."); return; }
    if (!result?.cashFlows.length || draft.mode === "loan") { setError("Resuelve un calendario de pagos antes de editarlo. Los préstamos se editan desde sus ajustes contractuales."); return; }
    const rows = result.cashFlows.filter(row => row.t !== selected && row.payment !== 0).map(row => ({ id: crypto.randomUUID(), start: String(row.t), count: "1", A1: String(row.payment), G: "0" }));
    rows.push({ id: crypto.randomUUID(), start: String(t), count: "1", A1: String(value), G: "0" });
    if (rows.length > 100) { setError("La edición detallada admite hasta 100 tramos. Usa el formulario de tramos para series mayores."); return; }
    const horizon = Math.max(t, result.cashFlows.at(-1)!.t);
    change({ ...draft, mode: "segmented", target: "all", known: { ...(result.metrics.i === undefined ? {} : { i: String(result.metrics.i*100) }) }, rate: {}, payments: [], segments: rows, schedule: { horizon: String(horizon), focal: draft.schedule.focal || "0" } });
    setSelected(undefined);
  }
  return <>
    <p className="muted">Selecciona una barra o un periodo. Al confirmar se conserva el calendario como flujo combinado editable. Los tramos uniformes o aritméticos se agregan en el formulario avanzado.</p>
    {result?.cashFlows.length ? <><div style={{ height: 300 }}><FlowCanvas rows={result.cashFlows} theme={theme} unit="Periodo" onSelect={select} /></div>
      <Form.Select aria-label="Seleccionar pago para editar" value="" onChange={e => select(Number(e.target.value))}><option value="">Seleccionar periodo</option>{result.cashFlows.map(row => <option key={row.t} value={row.t}>Periodo {row.t} · {row.payment}</option>)}</Form.Select>
      <Button className="soft mt-2" disabled={draft.mode === "loan"} onClick={() => { setSelected(-1); setTime(""); setAmount(""); setError(""); }}>Agregar pago extraordinario</Button></> : <p>Resuelve primero un calendario para editar sus movimientos.</p>}
    {selected !== undefined && <Modal show onHide={() => setSelected(undefined)} contentClassName="panel dialog" aria-labelledby="edit-payment-title"><Modal.Header closeButton><Modal.Title id="edit-payment-title">Editar pago</Modal.Title></Modal.Header><Modal.Body>
      <Alert variant="info">Una modificación individual puede romper la progresión aritmética. Confirmar convertirá el calendario en tramos independientes. Puedes deshacer esta operación.</Alert>
      <Form.Group controlId="edit-payment-time"><Form.Label>Posición temporal</Form.Label><Form.Control value={time} onChange={e => setTime(e.target.value)} /></Form.Group>
      <Form.Group controlId="edit-payment-value"><Form.Label>Importe del pago</Form.Label><Form.Control value={amount} onChange={e => setAmount(e.target.value)} /></Form.Group>
      <p className="muted">Si coincide con otro periodo, se sumarán ambos importes.</p>
      {error && <Alert variant="warning">{error}</Alert>}
      <Button className="primary" onClick={save}>Confirmar flujo combinado</Button>
    </Modal.Body></Modal>}
  </>;
}
