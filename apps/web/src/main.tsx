import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Alert, Badge, Button, Card, Col, Container, Form, ListGroup, Modal, Nav, Navbar, Row, Spinner } from "react-bootstrap";
import type { DictionaryEntry, Exercise, Formula, SolveInput, SolveResponse } from "@ecoseries/contracts";
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap-icons/font/bootstrap-icons.css";
import "katex/dist/katex.min.css";
import "../../../references/approved-custom.css";
import "./styles.css";
import { Calculator, emptyDraft, exerciseDraft, hasData, serialize, type Draft } from "./Calculator";
import { Results } from "./Results";
import { configurePresentation, Icon, MathText, periodLabels, request, useResource } from "./shared";
import { useDraftHistory } from "./history";
import { db, preference, validateSaved } from "./storage";
const AdvancedTools = lazy(() => import("./AdvancedTools"));

const theme = "aurora";
type Dialog = "library" | "dictionary" | "formulas";
type ExerciseSummary = Omit<Exercise, "input" | "variants">;

function Navigation({ open }: { open: (name: Dialog) => void }) {
  return <Navbar as="header" variant="dark" className="site-nav">
    <Container fluid className="nav-inner">
      <Navbar.Brand as="div" className="brand"><span className="logo"><Icon name="graph-up-arrow" /></span>
        <strong>Sis<span>Eco</span></strong>
      </Navbar.Brand>
      <Nav as="nav" className="topnav" aria-label="Navegación principal">
        <Nav.Link href="#inicio">Inicio</Nav.Link><Nav.Link href="#calculadora">Calculadora</Nav.Link>
        <Nav.Link as="button" type="button" onClick={() => open("library")}>Ejercicios</Nav.Link>
        <Nav.Link as="button" type="button" onClick={() => open("dictionary")}>Diccionario</Nav.Link>
        <Nav.Link as="button" type="button" onClick={() => open("formulas")}>Fórmulas</Nav.Link>
      </Nav>
    </Container>
  </Navbar>;
}

function Hero() {
  return <header className="hero">
    <div className="hero-copy">
      <h1>El valor del dinero,<br /><span className="gradient">a través del tiempo.</span></h1>
    </div>
    <div className="scene finance-scene" aria-label="Ejemplo ilustrativo de flujo creciente: cinco pagos desde 1000 hasta 2000 dólares">
      <div className="finance-orbit" aria-hidden="true" />
      <Card className="finance-card">
        <div className="finance-head"><span><Icon name="graph-up-arrow" /> ANÁLISIS DE FLUJO</span><span className="finance-sample">Ejemplo</span></div>
        <div className="finance-caption">Valor presente · USD</div>
        <div className="finance-amount">$5.204<span>,03</span></div>
        <div className="finance-detail"><span className="finance-up">↗ +$250 / periodo</span><span>i = 12%</span></div>
        <div className="finance-plot" aria-hidden="true">
          <div className="finance-grid" /><div className="finance-columns">
            {[50, 62.5, 75, 87.5, 100].map((height, index) => <div className="finance-column" key={height}>
              <div className="finance-bar" style={{ "--height": height + "%", "--delay": index * .09 + "s" } as React.CSSProperties} /><span>{index + 1}</span>
            </div>)}
          </div>
        </div>
        <div className="finance-bottom"><span>5 periodos</span><span>Serie creciente</span></div>
      </Card>
      <div className="finance-float"><span className="finance-mini-icon">%</span><div><small>INTERÉS POR PERIODO</small><strong>12,00%</strong></div></div>
    </div>
  </header>;
}

const modules = [
  { icon: "calculator", tag: "Cálculo", title: "Resolver ejercicios", text: "Ingresa únicamente los datos conocidos.", foot: "Detección de incógnitas" },
  { icon: "layers", tag: "Aprendizaje", title: "Paso a paso", text: "Comprende qué regla se utiliza y por qué.", foot: "Fórmulas y sustitución" },
  { icon: "graph-up-arrow", tag: "Visualización", title: "Flujo de efectivo", text: "Observa la serie y sus sumatorias.", foot: "Gráfica dinámica" },
  { icon: "journal-bookmark", tag: "Recursos", title: "Biblioteca", text: "Practica con ejercicios precargados.", foot: "Ejemplos editables", library: true },
];
function Modules({ library }: { library: () => void }) {
  return <section className="modules" aria-label="Herramientas">
    <Row className="g-3 module-grid">
      {modules.map((item, i) => <Col key={item.title} xs={12} sm={6} xl={3}>
        <Card className={"module-card module-" + i}>
          <Card.Body>
            <div className="module-top"><span className="module-icon"><Icon name={item.icon} /></span><Badge pill className="module-tag" bg="">{item.tag}</Badge></div>
            <Card.Title as="h3">{item.library ? <Button type="button" className="stretched-link" onClick={library}
              style={{ font: "inherit", letterSpacing: "inherit", color: "inherit", background: "transparent", border: 0, padding: 0, textAlign: "inherit" }}>{item.title}</Button> : item.title}</Card.Title><Card.Text>{item.text}</Card.Text>
            <div className="module-foot"><Icon name="check-circle" /> {item.foot}</div>
          </Card.Body>
        </Card>
      </Col>)}
    </Row>
  </section>;
}

function Resources({ dialog, symbol, onClose, onLoad, dictionary, formulas, library }: {
  dialog: Dialog; symbol: string; onClose: () => void; onLoad: (input: SolveInput) => void;
  dictionary: ReturnType<typeof useResource<DictionaryEntry[]>>; formulas: ReturnType<typeof useResource<Formula[]>>;
  library: ReturnType<typeof useResource<ExerciseSummary[]>>;
}) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Exercise>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [focused, setFocused] = useState(symbol);
  const sequence = useRef(0);
  const select = async (id: string) => {
    const version = ++sequence.current;
    setError(""); setLoading(true);
    try {
      const entry = await request<Exercise>("/api/exercises/" + encodeURIComponent(id));
      if (version === sequence.current) setSelected(entry);
    } catch {
      if (version === sequence.current) setError("No se pudo cargar el ejercicio.");
    } finally {
      if (version === sequence.current) setLoading(false);
    }
  };
  const matches = (text: string) => text.toLocaleLowerCase("es").includes(query.trim().toLocaleLowerCase("es"));
  const info = dialog === "dictionary" ? dictionary : dialog === "formulas" ? formulas : library;
  return <Modal show onHide={onClose} centered scrollable dialogClassName={"resource-modal resource-modal--" + dialog} contentClassName="panel dialog" aria-labelledby="resource-title">
    <div className="section-head">
      <Modal.Title as="h2" id="resource-title">{dialog === "library" ? "Biblioteca de ejercicios" : dialog === "dictionary" ? "Diccionario" : "Fórmulas"}</Modal.Title>
      <Button type="button" className="soft" aria-label="Cerrar" onClick={onClose}><Icon name="x-lg" /></Button>
    </div>
    <Modal.Body className="resource-body">
      {(error || info.error) && <Alert variant="warning" role="alert">{error || info.error}</Alert>}
      {info.error && <Button className="soft mb-2" onClick={info.retry}>Reintentar recurso</Button>}
      {(loading || !info.data && !info.error) && <Spinner role="status" aria-label="Cargando" />}
      {dialog !== "formulas" && !selected && !focused && <Form.Control type="search" aria-label="Buscar recurso" placeholder="Buscar…" className="resource-search"
        value={query} onChange={event => setQuery(event.target.value)} />}
      {dialog === "library" && (selected ? <div className="resource-entry">
        <Button type="button" className="soft" onClick={() => setSelected(undefined)}>Volver a la biblioteca</Button>
        <h3>{selected.title}{selected.page != null && <> · Página {selected.page}</>}</h3>
        <p>{selected.description}</p><p>Objetivo · {selected.objectives.join(", ")}</p>
        {selected.notes.map(note => <p key={note} className="muted">{note}</p>)}
        <Button className="primary" onClick={() => onLoad(selected.input)}>Cargar datos</Button>
        {selected.variants?.map(variant => <Button key={variant.label} className="soft ms-2" onClick={() => onLoad(variant.input)}>{variant.label}</Button>)}
      </div> : <ListGroup variant="flush">{library.data?.filter(entry => matches(entry.title + " " + entry.category + " " + entry.id))
        .map(entry => <ListGroup.Item key={entry.id} action onClick={() => void select(entry.id)}>
          <strong>{entry.title}</strong>{entry.page != null && <small> · Página {entry.page}</small>}
        </ListGroup.Item>)}</ListGroup>)}
      {dialog === "dictionary" && <>
        {focused && <Button className="soft" onClick={() => setFocused("")}>Ver todas las entradas</Button>}
        {dictionary.data?.filter(entry => focused ? entry.symbol === focused : matches(entry.symbol + " " + entry.name))
          .map(entry => <div className="resource-entry" key={entry.symbol}>
            <h3>{entry.symbol} · {entry.name}</h3><p>{entry.definition} Unidad: {entry.unit}.</p>
            <p>{entry.interpretation} {entry.example}</p><p className="muted">Error común · {entry.mistake}</p>
            {formulas.data?.filter(item => entry.formulas.includes(item.id)).map(item => <div className="formula" key={item.id}><MathText latex={item.latex} /></div>)}
          </div>)}
      </>}
      {dialog === "formulas" && formulas.data?.map(item => <div className="resource-entry" key={item.id}>
        <h3>{item.name}</h3><div className="formula"><MathText latex={item.latex} /></div><p className="muted">{item.note}</p>
      </div>)}
    </Modal.Body>
  </Modal>;
}

function App() {
  const history = useDraftHistory();
  const { draft } = history;
  const advanced = true;
  const [storageReady, setStorageReady] = useState(false);
  const [storageError, setStorageError] = useState("");
  const [digits] = useState(() => { const n=Number(preference("digits","2")); return Number.isInteger(n) && n>=0 && n<=10 ? n : 2; });
  const [currency] = useState(() => preference("currency","$"));
  const [locale] = useState(() => preference("locale","es-BO") === "en-US" ? "en-US" : "es-BO");
  configurePresentation(digits,currency,locale);
  const [result, setResult] = useState<SolveResponse>();
  const [revision, setRevision] = useState(0);
  const [formVersion, setFormVersion] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [dialog, setDialog] = useState<Dialog>();
  const [symbol, setSymbol] = useState("");
  const abort = useRef<AbortController>();
  const sequence = useRef(0);
  const dictionary = useResource<DictionaryEntry[]>("/api/dictionary");
  const formulas = useResource<Formula[]>("/api/formulas");
  const library = useResource<ExerciseSummary[]>("/api/exercises");
  useEffect(() => { document.body.dataset.theme = theme; }, []);
  useEffect(() => { void db.exercises.get("autosave").then(saved => { if (saved) history.change(validateSaved(saved)); setStorageReady(true); }).catch(() => { setStorageError("No se pudo recuperar la sesión local."); setStorageReady(true); }); }, []);
  useEffect(() => {
    if (!storageReady) return;
    const timer = window.setTimeout(() => { void db.exercises.put({ id: "autosave", version: 1, title: "Última sesión", updated: Date.now(), favorite: 0, draft, advanced }).catch(() => setStorageError("No se pudo guardar automáticamente. Exporta una copia JSON.")); }, 400);
    return () => clearTimeout(timer);
  }, [draft, advanced, storageReady]);

  const cancel = () => { sequence.current++; abort.current?.abort(); };
  const run = async (data: Draft) => {
    cancel();
    const version = sequence.current;
    const parsed = serialize(data);
    if (!parsed.success) {
      const first = parsed.error.issues[0];
      setError(first?.path.join(".") === "known.n" ? "El número de pagos debe ser entero entre 1 y 600. Valor ingresado: " + data.known.n : "Revisa «" + (first?.path.join(" · ") ?? "datos") + "». Completa el campo con un número válido y sus unidades.");
      setBusy(false); setResult(undefined);
      return;
    }
    const controller = new AbortController();
    abort.current = controller;
    setBusy(true); setError("");
    try {
      const response = await request<SolveResponse>("/api/solve", {
        method: "POST", signal: controller.signal, headers: { "Content-Type": "application/json" }, body: JSON.stringify(parsed.data),
      });
      if (version === sequence.current) { setResult(response); setRevision(previous => previous + 1); }
    } catch (cause) {
      if (version === sequence.current && !controller.signal.aborted) {
        setResult(undefined);
        setError(cause instanceof TypeError ? "Sin conexión con la API. Los datos siguen disponibles." : (cause as Error).message);
      }
    } finally {
      if (version === sequence.current) setBusy(false);
    }
  };
  // The delay is tied to form edits, independently of dialogs and theming.
  const [manual, setManual] = useState(0);
  const lastManual = useRef(0);
  useEffect(() => {
    const immediate = lastManual.current !== manual;
    lastManual.current = manual;
    if (!immediate && !hasData(draft)) return;
    const timer = window.setTimeout(() => void run(draft), immediate ? 0 : 300);
    return () => window.clearTimeout(timer);
  }, [draft, manual]);
  useEffect(() => () => { abort.current?.abort(); }, []);
  const change = (next: Draft) => {
    cancel();
    setBusy(false); setError(""); setResult(undefined);
    history.change(next);
  };
  const clear = () => { change(emptyDraft()); setFormVersion(previous => previous + 1); };
  const load = (input: SolveInput) => {
    change(exerciseDraft(input));
    setDialog(undefined);
    setFormVersion(previous => previous + 1);
    setManual(previous => previous + 1);
    document.getElementById("calculadora")?.scrollIntoView({ block: "start" });
  };
  const open = (name: Dialog) => { setSymbol(""); setDialog(name); };
  const help = (key: string) => { setSymbol(key); setDialog("dictionary"); };
  return <div className="shell">
    <Navigation open={open} />
    <Container as="main" fluid className="main" id="inicio">
      <Hero />
      <Modules library={() => open("library")} />
      {storageError && <Alert variant="warning">{storageError}</Alert>}
      <div className="workspace" id="calculadora">
        <Calculator key={formVersion} advanced={advanced} draft={draft} change={change} onSolve={() => setManual(previous => previous + 1)} onClear={clear}
          busy={busy} error={error} dictionary={dictionary.data} onHelp={help} conflict={result?.status === "inconsistent"} />
        <Results result={result} theme={theme} unit={draft.paymentPeriod ? periodLabels[draft.paymentPeriod] : ""} revision={revision} onHelp={help} updating={busy} advanced={advanced}
          onFix={(key, value) => change({ ...draft, known: { ...draft.known, [key]: String(key === "i" ? value * 100 : value) } })}
          focusField={key => { setTimeout(() => document.getElementById("known-" + key)?.focus(), 0); }} />
      </div>
      <Suspense fallback={<p>Cargando herramientas…</p>}><AdvancedTools draft={draft} result={result} change={change} theme={theme} /></Suspense>
    </Container>
    {dialog && <Resources key={dialog + symbol} dialog={dialog} symbol={symbol} onClose={() => setDialog(undefined)} onLoad={load}
      dictionary={dictionary} formulas={formulas} library={library} />}
  </div>;
}

createRoot(document.getElementById("root")!).render(<App />);
