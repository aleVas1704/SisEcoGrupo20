import { lazy, Suspense, useState } from "react";
import { Accordion, Alert, Button, ButtonGroup, Card, Modal, Table } from "react-bootstrap";
import { variables } from "@ecoseries/contracts";
import type { SolutionStep, SolveResponse, VariableKey } from "@ecoseries/contracts";
import { Icon, MathText, Panel, format, labels, money } from "./shared";

const FlowCanvas = lazy(() => import("./FlowCanvas"));
const ResolutionTree = lazy(() => import("./ResolutionTree"));
const statusLabels: Record<SolveResponse["status"], string> = {
  solved: "Resuelto", partial: "Resolución parcial", insufficient: "Datos insuficientes", inconsistent: "Datos contradictorios",
  multiple: "Varias soluciones", invalid: "Datos inválidos", search_limit: "Límite de búsqueda",
};
const decimal = new Intl.NumberFormat("es-BO", { maximumFractionDigits: 8 });

function Chart({ result, theme, unit }: { result: SolveResponse | undefined; theme: string; unit: string }) {
  const rows = result?.cashFlows;
  const hasRows = Boolean(rows?.length);
  return <Panel id="flujo" title="Flujo de efectivo" subtitle="Visualización dinámica" icon="graph-up-arrow">
    <div className="chart-body">
      {hasRows && rows ? <Suspense fallback={<p className="muted" role="status">Cargando gráfica…</p>}><FlowCanvas rows={rows} theme={theme} unit={unit} /></Suspense>
        : <><div className="chart-grid" aria-hidden="true" /><div className="empty"><Icon name="graph-up-arrow" /><br />Tu serie aparecerá aquí</div></>}
    </div>
    <div className="muted">
      {result?.metrics.G !== undefined && hasRows
        ? result.metrics.G === 0 ? "La serie es uniforme." : "Los pagos " + (result.metrics.G > 0 ? "aumentan " : "disminuyen ") + money(Math.abs(result.metrics.G)) + " por periodo."
        : hasRows ? "Los importes positivos representan ingresos y los negativos representan egresos." : null}
      {hasRows && result?.metrics.P !== undefined && " Equivalencia en el periodo 0: " + money(result.metrics.P) + "."}
      {result?.metrics.focalValue !== undefined && " Valor focal en t=" + result.metrics.focal + ": " + money(result.metrics.focalValue) + "."}
    </div>
  </Panel>;
}

function Step({ step, onHelp }: { step: SolutionStep; onHelp: (key: VariableKey) => void }) {
  return <div className="step solution-step" id={"step-" + step.number}>
    <p>{step.explanation}</p>
    {step.inputs.length > 0 && <div className="step-inputs"><span>Datos utilizados</span>
      {step.inputs.map((key, index) => variables.includes(key as VariableKey)
        ? <Button key={index} className="soft" size="sm" onClick={() => onHelp(key as VariableKey)}>{key}</Button>
        : <span key={index} className="chip">{key}</span>)}
    </div>}
    {([["Fórmula", step.formula], ["Despeje", step.rearrangement], ["Sustitución", step.substitution]] as const).map(([label, latex]) => latex &&
      <div className="formula" key={label}><small>{label}</small><MathText latex={latex} /></div>)}
    {Object.keys(step.outputs).length > 0 && <p>Resultado · {variables.filter(key => step.outputs[key] !== undefined)
      .map(key => key + " = " + format(key, step.outputs[key])).join(" · ")}</p>}
    {step.method && <p>Intervalo [{step.method.interval.map(value => decimal.format(value)).join(", ")}] · {step.method.iterations} iteraciones · tolerancia {step.method.tolerance.toExponential(1)}</p>}
  </div>;
}

function Procedure({ result, onHelp, onFix, focusField, advanced }: { result: SolveResponse | undefined; onHelp: (key: VariableKey) => void; onFix: (key: VariableKey, value: number) => void; focusField: (key: VariableKey) => void; advanced: boolean }) {
  const [origin, setOrigin] = useState<VariableKey>();
  const [tree, setTree] = useState(false);
  const [guided, setGuided] = useState(false);
  const [cursor, setCursor] = useState(0);
  const steps = result?.steps ?? [];
  const index = Math.min(cursor, Math.max(0, steps.length - 1));
  const step = steps[index];
  return <Panel id="procedimiento" title="Ruta de resolución" subtitle="Reglas y operaciones aplicadas" icon="braces"
    aside={<span className="status" role="status"><span className="dot" />{result ? statusLabels[result.status] : "En espera"}</span>}>
    <div className="line" />
    {!result && <div className="resolution-placeholder" aria-hidden="true">
      <span className="placeholder col-10" /><span className="placeholder col-8" /><span className="placeholder col-6" />
    </div>}
    {result?.warnings.map((warning, i) => <Alert key={i} variant={warning.severity === "error" ? "danger" : warning.severity === "info" ? "secondary" : "warning"} className="solver-alert">
      {warning.message}
      {warning.severity === "error" && result.status === "inconsistent" && <div><p>Comprueba los valores y las unidades de este conjunto de restricciones. Puedes editar o limpiar un dato para contrastar su valor calculado.</p><div className="d-flex gap-2 flex-wrap">{Object.entries(result.known).map(([key,value]) => <Button key={key} className="soft" onClick={() => focusField(key as VariableKey)}>{key} = {format(key as VariableKey,value)}</Button>)}</div></div>}
    </Alert>)}
    {result && (Object.keys(result.known).length > 0 || Object.keys(result.derived).length > 0) && <dl className="variable-summary">
      {variables.map(key => {
        const source = result.provenance[key];
        return <div key={key}><dt><Button className="soft" size="sm" aria-label={"Origen de " + key} onClick={() => setOrigin(key)}>{key}</Button></dt>
          <dd>{format(key, result.metrics[key])} <small>· {source === "input" ? "Ingresado" : source === "rule" ? "Deducido" : source === "numerical" ? "Numérico" : result.trace?.[key]?.state ?? "Pendiente"}</small></dd></div>;
      })}
    </dl>}
    {origin && result && <Modal show onHide={() => setOrigin(undefined)} contentClassName="panel dialog" aria-labelledby="origin-title"><Modal.Header closeButton><Modal.Title id="origin-title">Origen de {origin}</Modal.Title></Modal.Header><Modal.Body>
      <p>{result.trace?.[origin]?.state} · {format(origin, result.metrics[origin])}</p>
      {result.trace?.[origin]?.ruleId && <p>Regla {result.trace[origin]!.ruleId} · paso {result.trace[origin]!.step}</p>}
      <MathText latex={result.trace?.[origin]?.formula ?? ""} /><p>Dependencias · {result.trace?.[origin]?.inputs.join(", ") || "Dato original"}</p>
      {result.derived[origin] !== undefined && <Button className="primary" onClick={() => { onFix(origin, result.derived[origin]!); setOrigin(undefined); }}>Fijar como dato ingresado</Button>}
    </Modal.Body></Modal>}
    {!!result?.assistance?.length && <Accordion className="solver-accordion" defaultActiveKey="missing"><Accordion.Item eventKey="missing"><Accordion.Header>¿Qué información falta?</Accordion.Header><Accordion.Body>
      {result.assistance.map((item,index) => <div className="mb-2" key={index}><div className="d-flex gap-2 flex-wrap">{item.fields.map(key => <Button className="soft" key={key} onClick={() => focusField(key)}>{labels[key]}</Button>)}</div><small>{item.reason}</small></div>)}
    </Accordion.Body></Accordion.Item></Accordion>}
    {advanced && result && <Accordion className="solver-accordion" onSelect={key => setTree(key === "tree")}><Accordion.Item eventKey="tree"><Accordion.Header>Árbol de resolución</Accordion.Header><Accordion.Body>{tree && <Suspense fallback={<p>Cargando árbol…</p>}><ResolutionTree result={result} /></Suspense>}</Accordion.Body></Accordion.Item></Accordion>}
    {result && result.missing.length > 0 && result.cashFlows.length === 0 && <p className="muted">Pendientes: {result.missing.join(", ")}.</p>}
    {step ? <>
      <ButtonGroup size="sm" className="procedure-controls" aria-label="Modo de procedimiento">
        <Button className="soft" aria-pressed={!guided} onClick={() => setGuided(false)}>Ver solución completa</Button>
        <Button className="soft" aria-pressed={guided} onClick={() => { setCursor(0); setGuided(true); }}>Resolución guiada</Button>
      </ButtonGroup>
      {guided
        ? <><h4 className="guided-title">Paso {step.number} de {steps.length} · {step.title}</h4>
          <Step step={step} onHelp={onHelp} />
          <ButtonGroup size="sm" className="procedure-controls" aria-label="Navegar por los pasos">
            <Button className="soft" disabled={index === 0} onClick={() => setCursor(index - 1)}>Anterior</Button>
            <Button className="soft" disabled={index === steps.length - 1} onClick={() => setCursor(index + 1)}>Siguiente</Button>
            <Button className="soft" onClick={() => setCursor(0)}>Reiniciar procedimiento</Button>
          </ButtonGroup></>
        : <Accordion className="solver-accordion steps" alwaysOpen defaultActiveKey={steps.map(item => String(item.number))}>
          {steps.map(item => <Accordion.Item key={item.number} eventKey={String(item.number)}>
            <Accordion.Header>{item.number}. {item.title}</Accordion.Header>
            <Accordion.Body><Step step={item} onHelp={onHelp} /></Accordion.Body>
          </Accordion.Item>)}
        </Accordion>}
    </> : null}
    {result && result.alternatives.length > 0 && <div className="mt-3">
      <h4 className="guided-title">Alternativas</h4>
      <ul>{result.alternatives.map((alternative, index) => <li key={index}>
        {variables.filter(key => alternative.values[key] !== undefined).map(key => key + " = " + format(key, alternative.values[key])).join(" · ")}
        {alternative.approximate && " · Aproximación. Diferencia: " + money(alternative.residual)}
      </li>)}</ul>
    </div>}
    {result?.verification.map(check => <p className="muted mt-2 mb-0" key={check.label}>
      {check.passed ? "Verificado" : "Revisar"} · {check.label}: {money(check.expected)} / {money(check.actual)}.
    </p>)}
  </Panel>;
}

export function Results({ result, theme, unit, revision, onHelp, updating, onFix, focusField, advanced }: {
  result: SolveResponse | undefined; theme: string; unit: string; revision: number; onHelp: (key: VariableKey) => void; updating: boolean;
  onFix: (key: VariableKey, value: number) => void; focusField: (key: VariableKey) => void; advanced: boolean;
}) {
  const loan = result?.metrics.installment !== undefined;
  return <div className="right">
    {result && updating && <div role="status" className="muted">Actualizando cálculos…</div>}
    <div className="metrics">
      {(["P", "F", "Ae"] as const).map(key => <Card className="metric" key={key}>
        <span className="tag">{loan && key === "Ae" ? "Cuota contractual" : labels[key]}</span>
        <strong data-testid={"metric-" + key}>{format(key, result?.metrics[key])}</strong>
        <small>{key === "P" ? "Hoy" : key === "F" ? "Al final" : "Por periodo"}</small>
      </Card>)}
    </div>
    {loan && <Card className="panel">
      <div>Liquidación · {money(result?.metrics.settlement)}</div>
      <div>Exceso · {money(result?.metrics.excess)}</div>
      <div>Interés acumulado · {money(result?.metrics.interest)}</div>
    </Card>}
    <Chart result={result} theme={theme} unit={unit} />
    <div className="resolution-panels">
    <Procedure key={revision} result={result} onHelp={onHelp} onFix={onFix} focusField={focusField} advanced={advanced} />
    <Panel title="Desglose de la sumatoria" subtitle="Valor descontado de cada pago y acumulado total" icon="list-ul">
      <div className="tablewrap mt-2" tabIndex={result?.cashFlows.length ? 0 : -1} aria-label="Desplazar tabla de sumatoria">
        {result?.cashFlows.length ? <Table size="sm" className="table-borderless mb-0">
          <thead><tr>{["Periodo", "Pago", "Factor", "VP", "VP acumulado", "VF", "VF acumulado",
            ...(loan ? ["Saldo inicial", "Interés", "Amortización", "Saldo final"] : [])]
            .map(label => <th scope="col" key={label}>{label}</th>)}</tr></thead>
          <tbody>{result.cashFlows.map(row => <tr key={row.t}>
            <th scope="row">{row.t}</th><td>{money(row.payment)}</td><td>{row.discount === null ? "—" : decimal.format(row.discount)}</td>
            <td>{money(row.present)}</td><td>{money(row.presentAccumulated)}</td><td>{money(row.future)}</td><td>{money(row.futureAccumulated)}</td>
            {loan && <><td>{money(row.opening)}</td><td>{money(row.interest)}</td><td>{money(row.amortization)}</td><td>{money(row.closing)}</td></>}
          </tr>)}</tbody>
        </Table> : !result ? <div className="resolution-placeholder" aria-hidden="true">
          <span className="placeholder col-10" /><span className="placeholder col-8" /><span className="placeholder col-6" />
        </div> : null}
      </div>
    </Panel>
    </div>
  </div>;
}
