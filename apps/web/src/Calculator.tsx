import { useId } from "react";
import { Accordion, Alert, Button, Form, OverlayTrigger, Spinner, Tooltip } from "react-bootstrap";
import { solveRequestSchema, variables } from "@ecoseries/contracts";
import type { DictionaryEntry, PaymentPeriod, SolveInput, VariableKey } from "@ecoseries/contracts";
import { Icon, Panel, labels, periodLabels } from "./shared";
import { parseNumber } from "./numbers";

type PaymentRow = { id: string; t: string; value: string };
type SegmentRow = { id: string; start: string; count: string; A1: string; G: string };
type Raw = Record<string, string>;
export interface Draft {
  title?: string;
  statement?: string;
  mode: SolveInput["mode"];
  timing: "end" | "advance";
  target: VariableKey | "all";
  paymentPeriod: PaymentPeriod | "";
  paymentMonths?: string;
  known: Partial<Record<VariableKey, string>>;
  payments: PaymentRow[];
  segments: SegmentRow[];
  rate: Raw;
  revenue: Raw;
  schedule: Raw;
  loan: Raw;
  amountTolerance?: number;
}
const rowId = () => crypto.randomUUID();
const raw = (data: Record<string, string | number | undefined>): Raw =>
  Object.fromEntries(Object.entries(data).filter(([, value]) => value !== undefined).map(([key, value]) => [key, String(value)]));
const percent = (value: number) => String(Number((value * 100).toPrecision(15)));
const num = parseNumber;
const fraction = (value: string | undefined) => { const n = num(value); return n === undefined ? undefined : n / 100; };

export const emptyDraft = (): Draft => ({
  mode: "simple", timing: "end", target: "all", paymentPeriod: "", known: {}, payments: [], segments: [], rate: {}, revenue: {}, schedule: {}, loan: {},
});
export function exerciseDraft(input: SolveInput): Draft {
  const draft = emptyDraft();
  draft.mode = input.mode;
  if (input.mode === "simple") draft.timing = input.timing ?? "end";
  draft.target = input.target ?? "all";
  draft.paymentPeriod = input.paymentPeriod ?? "";
  if (input.paymentMonths !== undefined) draft.paymentMonths = String(input.paymentMonths);
  if (input.amountTolerance !== undefined) draft.amountTolerance = input.amountTolerance;
  draft.known = Object.fromEntries(variables.flatMap(key => {
    const value = input.known?.[key];
    return value == null ? [] : [[key, key === "i" ? percent(value) : String(value)]];
  }));
  draft.payments = (input.payments ?? []).map(row => ({ id: rowId(), t: String(row.t), value: String(row.value) }));
  if (input.rate) draft.rate = { ...raw(input.rate), value: percent(input.rate.value) };
  if (input.mode === "simple" && input.revenue) draft.revenue = { ...raw(input.revenue), saving: percent(input.revenue.saving) };
  if (input.mode === "segmented") draft.schedule = raw({ focal: input.focal, horizon: input.horizon });
  if (input.mode === "loan") draft.loan = raw({
    principal: input.loan.principal, term: input.loan.term, settlement: input.loan.settlement?.t, timing: input.loan.settlement?.timing,
  });
  const segments = input.mode === "segmented" ? input.segments : input.mode === "loan" ? input.loan.adjustments : [];
  draft.segments = segments.map(row => ({ id: rowId(), start: String(row.start), count: String(row.count), A1: String(row.A1), G: String(row.G) }));
  return draft;
}

export function serialize(draft: Draft) {
  const scheduled = draft.mode !== "simple";
  const known = Object.fromEntries(variables.map(key => [
    key, scheduled && key !== "i" ? null : (key === "i" ? fraction(draft.known[key]) : num(draft.known[key])) ?? null,
  ]));
  const base = {
    mode: draft.mode, target: draft.target, known,
    payments: scheduled ? [] : draft.payments.filter(row => row.t || row.value).map(row => ({ t: num(row.t), value: num(row.value) })),
    ...(draft.paymentPeriod ? { paymentPeriod: draft.paymentPeriod } : {}),
    ...(draft.paymentPeriod === "custom" ? { paymentMonths: num(draft.paymentMonths) } : {}),
    ...(draft.rate.kind && (draft.rate.value || draft.rate.period) ? { rate: {
      kind: draft.rate.kind, period: draft.rate.period, value: fraction(draft.rate.value),
      ...(draft.rate.period === "custom" ? { months: num(draft.rate.months) } : {}),
      ...(draft.rate.kind === "nominal" ? { compounds: num(draft.rate.compounds) } : {}),
    } } : {}),
    ...(draft.amountTolerance === undefined ? {} : { amountTolerance: draft.amountTolerance }),
  };
  const segments = draft.segments.filter(row => row.start || row.count || row.A1 || row.G)
    .map(row => ({ start: num(row.start), count: num(row.count), A1: num(row.A1), G: num(row.G) }));
  if (draft.mode === "segmented") return solveRequestSchema.safeParse({
    ...base, segments, horizon: num(draft.schedule.horizon), focal: num(draft.schedule.focal),
  });
  if (draft.mode === "loan") return solveRequestSchema.safeParse({
    ...base, loan: {
      principal: num(draft.loan.principal), term: num(draft.loan.term), adjustments: segments,
      ...(draft.loan.settlement ? { settlement: { t: num(draft.loan.settlement), timing: draft.loan.timing || "before" } } : {}),
    },
  });
  return solveRequestSchema.safeParse({
    ...base, timing: draft.timing, ...(Object.values(draft.revenue).some(Boolean) ? { revenue: {
      units: num(draft.revenue.units), price: num(draft.revenue.price), increment: num(draft.revenue.increment), saving: fraction(draft.revenue.saving),
    } } : {}),
  });
}

export const knownCount = (draft: Draft) => Object.entries(draft.known)
  .filter(([key, value]) => value && (draft.mode === "simple" || key === "i")).length;
export const hasData = (draft: Draft) => knownCount(draft) > 0 || !!draft.rate.value
  || (draft.mode === "simple" ? draft.payments.some(row => row.t || row.value) || Object.values(draft.revenue).some(Boolean)
    : draft.segments.some(row => row.start || row.count || row.A1 || row.G) || !!draft.loan.principal || !!draft.loan.term);

function NumberField({ label, value, onChange, whole = false }: {
  label: string; value: string | undefined; onChange: (value: string) => void; whole?: boolean;
}) {
  const id = useId();
  return <Form.Group controlId={id} className="field">
    <Form.Label>{label}</Form.Label>
    <Form.Control type="text" inputMode={whole ? "numeric" : "decimal"} value={value ?? ""} onChange={event => onChange(event.target.value)} />
  </Form.Group>;
}
const periods = Object.entries(periodLabels).map(([value, name]) => <option key={value} value={value}>{name}</option>);

function SmallSelect({ label, value, onChange, children }: {
  label: string; value: string | undefined; onChange: (value: string) => void; children: React.ReactNode;
}) {
  const id = useId();
  return <Form.Group controlId={id} className="field">
    <Form.Label>{label}</Form.Label>
    <Form.Select value={value ?? ""} onChange={event => onChange(event.target.value)}>{children}</Form.Select>
  </Form.Group>;
}

export function Calculator({ draft, change, onSolve, onClear, live, onLive, busy, error, dictionary, onHelp, conflict, advanced }: {
  draft: Draft; change: (draft: Draft) => void; onSolve: () => void; onClear: () => void;
  live: boolean; onLive: (value: boolean) => void; busy: boolean; error: string;
  dictionary?: DictionaryEntry[] | undefined; onHelp: (symbol: string) => void; conflict: boolean;
  advanced: boolean;
}) {
  const simple = draft.mode === "simple";
  const setRaw = (group: "rate" | "revenue" | "schedule" | "loan", key: string, value: string) =>
    change({ ...draft, [group]: { ...draft[group], [key]: value } });
  const rawField = (group: "rate" | "revenue" | "schedule" | "loan", key: string, label: string, whole = false) =>
    <NumberField key={key} label={label} value={draft[group][key]} whole={whole} onChange={value => setRaw(group, key, value)} />;
  return <Panel title="Variables de entrada" subtitle="Completa solo los datos conocidos." icon="sliders">
    <Form className="solver-form" noValidate onKeyDown={event => { if ((event.ctrlKey || event.metaKey) && event.key === "Enter") { event.preventDefault(); onSolve(); } }} onSubmit={event => { event.preventDefault(); onSolve(); }}>
      <div className="fields">
        {(simple ? variables.filter(key => advanced || ["A1", "G", "i", "n", draft.target].includes(key) || !!draft.known[key]) : ["i"] as const).map(key => <Form.Group className="field" key={key} controlId={"known-" + key}>
          <div className="field-label">
            <Form.Label>{labels[key]}{key === "i" ? " (%)" : ""}</Form.Label>
            <OverlayTrigger placement="top" trigger={["hover", "focus"]} overlay={<Tooltip id={"help-" + key}>
              {dictionary?.find(entry => entry.symbol === key)?.definition ?? labels[key]}
            </Tooltip>}>
              <Button type="button" className="soft info-button" aria-label={"Información sobre " + labels[key]} onClick={() => onHelp(key)}><Icon name="info-circle" /></Button>
            </OverlayTrigger>
          </div>
          <div className="input-wrap">
            <b aria-hidden="true">{key}</b>
            <Form.Control type="text" inputMode={key === "n" ? "numeric" : "decimal"} value={draft.known[key] ?? ""}
              isInvalid={conflict && Boolean(draft.known[key])}
              onChange={event => change({ ...draft, known: { ...draft.known, [key]: event.target.value } })} />
          </div>
          {draft.known[key] && <div className="muted small">Interpretado como {Number.isFinite(num(draft.known[key])) ? String(num(draft.known[key])) : "valor inválido"} {key === "i" ? "%" : key === "n" ? "pagos" : "u.m."} <Button className="soft" size="sm" aria-label={"Limpiar " + labels[key]} onClick={() => change({ ...draft, known: { ...draft.known, [key]: "" } })}>×</Button></div>}
        </Form.Group>)}
      </div>
      <div className="line" />
      <div className="options solver-options">
        <SmallSelect label="Periodo de pago" value={draft.paymentPeriod} onChange={value => change({ ...draft, paymentPeriod: value as Draft["paymentPeriod"] })}>
          <option value="">Sin especificar</option>{periods}
        </SmallSelect>
        <SmallSelect label="Objetivo" value={draft.target} onChange={value => change({ ...draft, target: value as Draft["target"] })}>
          <option value="all">Todas las posibles</option>
          {(simple ? variables : ["P", "F", "Ae", "S", "i", "n"] as const).map(key => <option key={key} value={key}>{labels[key]}</option>)}
        </SmallSelect>
        {advanced && <SmallSelect label="Modelo" value={draft.mode} onChange={value => change({ ...draft, mode: value as Draft["mode"], target: "all" })}>
          <option value="simple">Gradiente simple</option><option value="segmented">Serie por tramos</option><option value="loan">Préstamo</option>
        </SmallSelect>}
      </div>
      {draft.mode === "segmented" && <div className="fields mt-3">
        {rawField("schedule", "horizon", "Horizonte", true)}{rawField("schedule", "focal", "Fecha focal", true)}
      </div>}
      {draft.paymentPeriod === "custom" && <NumberField label="Meses por pago" value={draft.paymentMonths} onChange={value => change({ ...draft, paymentMonths: value })} />}
      {draft.mode === "loan" && <div className="fields mt-3">
        {rawField("loan", "principal", "Capital prestado")}{rawField("loan", "term", "Plazo contractual", true)}
        {rawField("loan", "settlement", "Periodo de liquidación", true)}
        <SmallSelect label="Momento de liquidación" value={draft.loan.timing || "before"} onChange={value => setRaw("loan", "timing", value)}>
          <option value="before">Antes de la cuota</option><option value="after">Después de la cuota</option>
        </SmallSelect>
      </div>}
      <div className="line" />
      {advanced && <Accordion className="solver-accordion" alwaysOpen defaultActiveKey={[
        ...(draft.payments.length ? ["payments"] : []), ...(draft.rate.kind ? ["rate"] : []),
        ...(draft.segments.length ? ["segments"] : []), ...(Object.keys(draft.revenue).length ? ["revenue"] : []),
        ...(draft.timing === "advance" ? ["timing"] : []),
      ]}>
        {simple && <Accordion.Item eventKey="payments">
          <Accordion.Header><Icon name="plus-circle" /> Pagos individuales conocidos</Accordion.Header>
          <Accordion.Body>
            {draft.payments.map((row, index) => <div className="extra-row-grid" key={row.id}>
              {(["t", "value"] as const).map(key => <NumberField key={key} label={(key === "t" ? "Periodo " : "Importe ") + (index + 1)}
                value={row[key]} whole={key === "t"} onChange={value => change({ ...draft, payments: draft.payments.map(item => item.id === row.id ? { ...item, [key]: value } : item) })} />)}
              <Button type="button" className="soft" aria-label={"Quitar pago " + (index + 1)} onClick={() => change({ ...draft, payments: draft.payments.filter(item => item.id !== row.id) })}><Icon name="trash" /></Button>
            </div>)}
            <Button className="soft" type="button" onClick={() => change({ ...draft, payments: [...draft.payments, { id: rowId(), t: "", value: "" }] })}>Agregar periodo y pago</Button>
          </Accordion.Body>
        </Accordion.Item>}
        {simple && <Accordion.Item eventKey="timing">
          <Accordion.Header><Icon name="calendar2" /> Momento de los pagos</Accordion.Header>
          <Accordion.Body>
            <SmallSelect label="Ubicación de la serie" value={draft.timing} onChange={value => change({ ...draft, timing: value as Draft["timing"] })}>
              <option value="end">Vencida · primer pago en t=1</option><option value="advance">Anticipada · primer pago en t=0</option>
            </SmallSelect>
            <p className="muted mb-0 mt-2">Los pagos conocidos se registran por posición. La posición 1 corresponde al primer pago.</p>
          </Accordion.Body>
        </Accordion.Item>}
        <Accordion.Item eventKey="rate">
          <Accordion.Header><Icon name="percent" /> Conversión de tasas</Accordion.Header>
          <Accordion.Body className="fields">
            <SmallSelect label="Tipo de tasa" value={draft.rate.kind} onChange={value => setRaw("rate", "kind", value)}>
              <option value="">Sin conversión</option><option value="effective">Efectiva</option><option value="nominal">Nominal</option><option value="continuous">Continua</option>
            </SmallSelect>
            {draft.rate.kind && <>
              {rawField("rate", "value", "Tasa original (%)")}
              <SmallSelect label="Periodo de cotización" value={draft.rate.period} onChange={value => setRaw("rate", "period", value)}>
                <option value="">Seleccionar</option>{periods}
              </SmallSelect>
              {draft.rate.kind === "nominal" && rawField("rate", "compounds", "Capitalizaciones por periodo", true)}
              {draft.rate.period === "custom" && rawField("rate", "months", "Meses de cotización")}
            </>}
          </Accordion.Body>
        </Accordion.Item>
        {simple ? <Accordion.Item eventKey="revenue">
          <Accordion.Header><Icon name="box-seam" /> Datos de ventas y ahorro</Accordion.Header>
          <Accordion.Body className="fields">
            {rawField("revenue", "units", "Unidades por periodo")}{rawField("revenue", "price", "Precio inicial")}
            {rawField("revenue", "increment", "Incremento por unidad")}{rawField("revenue", "saving", "Ingresos ahorrados (%)")}
          </Accordion.Body>
        </Accordion.Item> : <Accordion.Item eventKey="segments">
          <Accordion.Header><Icon name="layers" /> {draft.mode === "loan" ? "Ajustes a la cuota" : "Tramos de pagos"}</Accordion.Header>
          <Accordion.Body>
            {draft.segments.map((row, index) => <fieldset className="segment-editor" key={row.id}>
              <legend className="muted">Tramo {index + 1}</legend>
              <div className="fields">
                {([["start", "Periodo inicial"], ["count", "Cantidad de pagos"], ["A1", "Primer importe"], ["G", "Gradiente (0 si es fijo)"]] as const).map(([key, label]) =>
                  <NumberField key={key} label={label} value={row[key]} whole={key === "start" || key === "count"}
                    onChange={value => change({ ...draft, segments: draft.segments.map(item => item.id === row.id ? { ...item, [key]: value } : item) })} />)}
              </div>
              <Button type="button" className="soft mt-2" onClick={() => change({ ...draft, segments: draft.segments.filter(item => item.id !== row.id) })}>Quitar tramo {index + 1}</Button>
            </fieldset>)}
            <Button type="button" className="soft" onClick={() => change({ ...draft, segments: [...draft.segments, { id: rowId(), start: "", count: "", A1: "", G: "" }] })}>Agregar tramo</Button>
          </Accordion.Body>
        </Accordion.Item>}
      </Accordion>}
      <p className="muted small">Ctrl+Enter para resolver. Se acepta 1.500,25 o 1500.25. Un separador aislado se interpreta como decimal.</p>
      <div className="actions">
        <Button type="submit" className="primary">{busy ? <Spinner size="sm" role="status" aria-label="Calculando" /> : <Icon name="stars" />} Resolver</Button>
        <Button type="button" className="soft" title="Limpiar datos" aria-label="Limpiar datos" onClick={onClear}><Icon name="arrow-counterclockwise" /></Button>
      </div>
      <div className="section-head solver-footer">
        <span className="muted">{knownCount(draft)} datos ingresados</span>
        <Form.Check id="live" label="Tiempo real" checked={live} onChange={event => onLive(event.target.checked)} />
      </div>
      {error && <Alert className="mt-3 mb-0" variant="warning" role="alert">{error}</Alert>}
    </Form>
  </Panel>;
}
