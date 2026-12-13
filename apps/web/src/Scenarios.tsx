import { useEffect, useRef, useState } from "react";
import { Alert, Button, Form, Table } from "react-bootstrap";
import type { SolveRequest, SolveResponse, VariableKey } from "@ecoseries/contracts";
import { batchRequestSchema } from "@ecoseries/contracts";
import { serialize, type Draft } from "./Calculator";
import { parseNumber } from "./numbers";
import { format, labels, money, request } from "./shared";
import AnalysisChart from "./AnalysisChart";

export default function Scenarios({ draft }: { draft: Draft }) {
  const [scenarios, setScenarios] = useState<{ name: string; input: SolveRequest }[]>([]);
  const [results, setResults] = useState<SolveResponse[]>([]), [message, setMessage] = useState("");
  const [key, setKey] = useState<VariableKey>("i"), [minimum, setMinimum] = useState(""), [maximum, setMaximum] = useState(""), [increment, setIncrement] = useState("");
  const [output, setOutput] = useState<VariableKey>("P"), [points, setPoints] = useState<{ x: number; y: number | null }[]>([]);
  const [busy, setBusy] = useState(false);
  const abort = useRef<AbortController>();
  const revision = useRef(0);
  function invalidate() { revision.current++; abort.current?.abort(); setBusy(false); }
  useEffect(() => { invalidate(); setResults([]); setPoints([]); setBusy(false); }, [draft]);
  useEffect(() => () => abort.current?.abort(), []);
  async function batch(inputs: SolveRequest[]) {
    const parsed = batchRequestSchema.safeParse({ inputs });
    if (!parsed.success) throw new Error("Usa hasta 40 escenarios, con tasa y plazo explícitos.");
    abort.current?.abort(); const controller = new AbortController(); abort.current = controller;
    const response = await request<{ results: SolveResponse[] }>("/api/solve/batch", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(parsed.data), signal: controller.signal });
    controller.signal.throwIfAborted();
    return response.results;
  }
  async function run(action: () => Promise<void>) { const version = ++revision.current; setBusy(true); setMessage(""); try { await action(); } catch (error) { if (version === revision.current && !(error instanceof DOMException && error.name === "AbortError")) setMessage((error as Error).message); } finally { if (version === revision.current) setBusy(false); } }
  function snapshot() { invalidate(); const parsed = serialize(draft); if (!parsed.success) { setMessage("Revisa el ejercicio antes de crear un escenario."); return; } setScenarios([...scenarios, { name: "Escenario " + (scenarios.length+1), input: structuredClone(parsed.data) }]); setResults([]); }
  function update(index: number, field: VariableKey, text: string) {
    const value = parseNumber(text);
    if (value !== undefined && !Number.isFinite(value)) { setMessage("Ingresa un valor numérico válido."); return; }
    setScenarios(scenarios.map((scenario, j) => j === index ? { ...scenario, input: { ...scenario.input, ...(field === "i" ? { rate: undefined } : {}), known: { ...scenario.input.known, [field]: value === undefined ? null : field === "i" ? value / 100 : value } } as SolveRequest } : scenario));
    invalidate(); setResults([]);
  }
  return <div>
    <Button className="soft" disabled={scenarios.length >= 8} onClick={snapshot}>Duplicar actual como escenario</Button>
    {scenarios.map((scenario,index) => <fieldset key={index} className="segment-editor"><legend>{scenario.name}</legend><div className="fields">
      {(["A1","G","i","n"] as const).map(field => <Form.Group key={field} controlId={"scenario-"+index+field}><Form.Label>{labels[field]}</Form.Label><Form.Control type="number" step="any" value={scenario.input.known[field] == null ? "" : scenario.input.known[field]! * (field === "i" ? 100 : 1)} onChange={e => update(index,field,e.target.value)} /></Form.Group>)}
    </div><Button className="soft" onClick={() => { invalidate(); setScenarios(scenarios.filter((_,j) => j !== index)); setResults([]); }}>Quitar escenario</Button></fieldset>)}
    <Button className="primary my-2" disabled={busy || scenarios.length < 2} onClick={() => void run(async () => setResults(await batch(scenarios.map(item => item.input))))}>Comparar escenarios</Button>
    {!!results.length && <><Table responsive><thead><tr><th>Escenario</th><th>Variable</th><th>Resultado</th><th>Diferencia absoluta</th><th>Diferencia (%)</th><th>Estado</th></tr></thead><tbody>{results.flatMap((result,index) => (["P","F","Ae","S"] as const).map(field => {
      const value=result.metrics[field],base=results[0]?.metrics[field];
      return <tr key={index+field}><th>{scenarios[index]?.name}</th><th>{field}</th><td>{format(field,value)}</td><td>{value !== undefined && base !== undefined ? money(value-base) : "—"}</td><td>{value !== undefined && base ? ((value-base)/Math.abs(base)*100).toFixed(2) : "—"}</td><td>{result.status}</td></tr>;
    }))}</tbody></Table><AnalysisChart x={Array.from({ length: Math.max(...results.map(item => item.cashFlows.length)) },(_,i) => String(i))} series={results.map((item,index) => ({ name: scenarios[index]!.name, values: item.cashFlows.map(row => row.payment) }))} />
    <Button className="soft" disabled={busy} onClick={() => void run(async () => { const {exportExcel}=await import("./exports"); await exportExcel(scenarios[0]!.input,results[0]!,"Comparación de escenarios",scenarios.map((scenario,index)=>({...scenario,result:results[index]!}))); })}>Exportar comparación a Excel</Button></>}
    <h4 className="mt-4">Análisis de sensibilidad</h4><div className="fields">
      <Form.Group controlId="sensitivity-variable"><Form.Label>Variable que cambia</Form.Label><Form.Select value={key} onChange={e => { invalidate(); setKey(e.target.value as VariableKey); setPoints([]); }}>{["A1","G","i","n"].map(field => <option key={field}>{field}</option>)}</Form.Select></Form.Group>
      {([["Mínimo",minimum,setMinimum],["Máximo",maximum,setMaximum],["Incremento",increment,setIncrement]] as const).map(([label,value,set]) => <Form.Group key={label} controlId={"sensitivity-"+label}><Form.Label>{label}</Form.Label><Form.Control value={value} inputMode="decimal" onChange={e => { invalidate(); set(e.target.value); setPoints([]); }} /></Form.Group>)}
      <Form.Group controlId="sensitivity-output"><Form.Label>Resultado a analizar</Form.Label><Form.Select value={output} onChange={e => { invalidate(); setOutput(e.target.value as VariableKey); setPoints([]); }}>{["P","F","Ae","S"].map(field => <option key={field}>{field}</option>)}</Form.Select></Form.Group>
    </div><Button className="primary mt-2" disabled={busy} onClick={() => void run(async () => {
      setPoints([]); const parsed = serialize(draft); const min = parseNumber(minimum), max = parseNumber(maximum), step = parseNumber(increment);
      if (!parsed.success || min === undefined || max === undefined || step === undefined || ![min,max,step].every(Number.isFinite) || step <= 0 || max < min) throw new Error("Completa un intervalo válido e incremento positivo.");
      const count = Math.floor((max-min)/step+1e-9)+1;
      if (count > 40) throw new Error("Reduce el intervalo a un máximo de 40 puntos.");
      const values = Array.from({ length: count },(_,i) => min+i*step);
      const inputs = values.map(value => ({ ...parsed.data, ...(key === "i" ? { rate: undefined } : {}), known: { ...parsed.data.known, [key]: key === "i" ? value/100 : value } }) as SolveRequest);
      const responses = await batch(inputs);
      setPoints(responses.map((response,index) => ({ x: values[index]!, y: ["solved","partial"].includes(response.status) ? response.metrics[output] ?? null : null })));
      if (responses.some(response => !["solved","partial"].includes(response.status))) setMessage("Hay puntos incompatibles o no resueltos. Se muestran como huecos.");
    })}>Analizar sensibilidad</Button>
    {!!points.length && <AnalysisChart x={points.map(point => String(point.x))} series={[{ name: output, values: points.map(point => point.y) }]} />}
    {message && <Alert className="mt-2" variant="warning">{message}</Alert>}
  </div>;
}
