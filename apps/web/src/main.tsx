import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Accordion, Alert, Badge, Button, Card, Col, Container, Dropdown, Form, ListGroup, Modal, Nav, Navbar, Row, Spinner } from "react-bootstrap";
import type { DictionaryEntry, Exercise, Formula, SolveInput, SolveResponse } from "@ecoseries/contracts";
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap-icons/font/bootstrap-icons.css";
import "katex/dist/katex.min.css";
import "../../../references/approved-custom.css";
import "./styles.css";
import { Calculator, emptyDraft, exerciseDraft, hasData, serialize, type Draft } from "./Calculator";
import { Results } from "./Results";
import { configurePresentation, Icon, MathText, periodLabels, request, useResource } from "./shared";
import { ENGINE_VERSION } from "@ecoseries/contracts";
import { useDraftHistory } from "./history";
import { db, preference, savePreference, validateSaved, type SavedExercise } from "./storage";
const PersonalLibrary = lazy(() => import("./PersonalLibrary"));
const AdvancedTools = lazy(() => import("./AdvancedTools"));

const themes = { aurora: "Amarillo / tinta", cyber: "Turquesa / tinta", plasma: "Rojo / carbón", copper: "Crema / azul" };
type Theme = keyof typeof themes;
type Dialog = "library" | "dictionary" | "formulas";
type ExerciseSummary = Omit<Exercise, "input" | "variants">;

function Navigation({ theme, onTheme, open }: { theme: Theme; onTheme: (theme: Theme) => void; open: (name: Dialog) => void }) {
  return <Navbar as="header" variant="dark" className="site-nav">
    <Container fluid className="nav-inner">
      <Navbar.Brand href="#inicio" className="brand"><span className="logo"><Icon name="graph-up-arrow" /></span>
        <div><strong>Eco<span>Series</span></strong><small>FINANCE / ESTUDIO ECONÓMICO</small></div>
      </Navbar.Brand>
      <Nav as="nav" className="topnav" aria-label="Navegación principal">
        <Nav.Link href="#inicio">Inicio</Nav.Link><Nav.Link href="#calculadora">Calculadora</Nav.Link>
        <Nav.Link as="button" type="button" onClick={() => open("library")}>Ejercicios</Nav.Link>
        <Nav.Link as="button" type="button" onClick={() => open("dictionary")}>Diccionario</Nav.Link>
        <Nav.Link as="button" type="button" onClick={() => open("formulas")}>Fórmulas</Nav.Link>
      </Nav>
      <Dropdown align="end">
        <Dropdown.Toggle className="theme-menu"><Icon name="palette" /> <span>Paleta</span></Dropdown.Toggle>
        <Dropdown.Menu className="theme-dropdown">
          {(Object.entries(themes) as [Theme, string][]).map(([key, name]) => <Dropdown.Item as="button" className="theme"
            key={key} data-theme={key} aria-pressed={theme === key} onClick={() => onTheme(key)}>
            <span className="swatches" aria-hidden="true"><b /><b /><b /></span> {name}
          </Dropdown.Item>)}
        </Dropdown.Menu>
      </Dropdown>
      <Button href="#calculadora" className="primary nav-cta">Resolver <Icon name="arrow-up-right" /></Button>
    </Container>
  </Navbar>;
}

function Hero({ demo }: { demo: () => void }) {
  return <header className="hero">
    <div className="hero-copy">
      <div className="eyebrow"><span className="dot" /> INGENIERÍA ECONÓMICA <span className="eyebrow-divider" /> UNIDAD 02</div>
      <h1>El valor del dinero,<br /><span className="gradient">a través del tiempo.</span></h1>
      <p>Analiza flujos de efectivo, calcula equivalencias financieras y comprende el gradiente aritmético, desde los datos hasta la decisión.</p>
      <div className="hero-actions">
        <Button href="#calculadora" className="primary">Empezar a resolver <Icon name="arrow-up-right" /></Button>
        <Button type="button" variant="outline-secondary" className="demo-btn" onClick={demo}><Icon name="play-circle" /> Probar ejemplo</Button>
      </div>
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
  { icon: "calculator", tag: "Cálculo", title: "Resolver ejercicios", text: "Ingresa únicamente los datos conocidos.", foot: "Detección de incógnitas", href: "#calculadora" },
  { icon: "layers", tag: "Aprendizaje", title: "Paso a paso", text: "Comprende qué regla se utiliza y por qué.", foot: "Fórmulas y sustitución", href: "#procedimiento" },
  { icon: "graph-up-arrow", tag: "Visualización", title: "Flujo de efectivo", text: "Observa la serie y sus sumatorias.", foot: "Gráfica dinámica", href: "#flujo" },
  { icon: "journal-bookmark", tag: "Recursos", title: "Biblioteca", text: "Practica con ejercicios precargados.", foot: "Ejemplos editables" },
];
function Modules({ library }: { library: () => void }) {
  return <section className="modules" aria-label="Herramientas">
    <div className="section-head module-heading"><div><div className="small">TU ESPACIO DE TRABAJO</div><h2>Herramientas para tu análisis financiero.</h2></div></div>
    <Row className="g-3 module-grid">
      {modules.map((item, i) => <Col key={item.title} xs={12} sm={6} xl={3}>
        <Card className={"module-card module-" + i}>
          <Card.Body>
            <div className="module-top"><span className="module-icon"><Icon name={item.icon} /></span><Badge pill className="module-tag" bg="">{item.tag}</Badge></div>
            <Card.Title as="h3">{item.title}</Card.Title><Card.Text>{item.text}</Card.Text>
            <div className="module-foot"><Icon name="check-circle" /> {item.foot}</div>
            {item.href ? <Card.Link href={item.href} className="stretched-link module-link" aria-label={item.title}><Icon name="arrow-up-right" /></Card.Link>
              : <Button type="button" className="stretched-link module-link" onClick={library} aria-label={item.title}><Icon name="arrow-up-right" /></Button>}
          </Card.Body>
        </Card>
      </Col>)}
    </Row>
  </section>;
}

function Resources({ dialog, symbol, onClose, onLoad, dictionary, formulas, library }: {
  dialog: Dialog; symbol: string; onClose: () => void; onLoad: (exercise: Exercise, input: SolveInput) => void;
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
  return <Modal show onHide={onClose} centered scrollable contentClassName="panel dialog" aria-labelledby="resource-title">
    <div className="section-head">
      <Modal.Title as="h2" id="resource-title">{dialog === "library" ? "Biblioteca de ejercicios" : dialog === "dictionary" ? "Diccionario" : "Fórmulas"}</Modal.Title>
      <Button type="button" className="soft" aria-label="Cerrar" onClick={onClose}><Icon name="x-lg" /></Button>
    </div>
    <Modal.Body className="p-0">
      {(error || info.error) && <Alert variant="warning" role="alert">{error || info.error}</Alert>}
      {(loading || !info.data && !info.error) && <Spinner role="status" aria-label="Cargando" />}
      {dialog !== "formulas" && !selected && !focused && <Form.Control type="search" aria-label="Buscar recurso" placeholder="Buscar…" className="resource-search"
        value={query} onChange={event => setQuery(event.target.value)} />}
      {dialog === "library" && (selected ? <div className="resource-entry">
        <Button type="button" className="soft" onClick={() => setSelected(undefined)}>Volver a la biblioteca</Button>
        <h3>{selected.title}</h3>
        <p className="muted">Página {selected.page} · {selected.category} · {selected.difficulty}</p>
        <p>{selected.description}</p><p>Objetivo · {selected.objectives.join(", ")}</p>
        {selected.notes.map(note => <p key={note} className="muted">{note}</p>)}
        <Button className="primary" onClick={() => onLoad(selected, selected.input)}>Cargar datos</Button>
        {selected.variants?.map(variant => <Button key={variant.label} className="soft ms-2" onClick={() => onLoad(selected, variant.input)}>{variant.label}</Button>)}
      </div> : <ListGroup variant="flush">{library.data?.filter(entry => matches(entry.title + " " + entry.category + " " + entry.id))
        .map(entry => <ListGroup.Item key={entry.id} action onClick={() => void select(entry.id)}>
          <strong>{entry.title}</strong><small> · {entry.category} · p. {entry.page}</small>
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
  const [theme, setTheme] = useState<Theme>(() => { const value = preference("theme", "aurora"); return value in themes ? value as Theme : "aurora"; });
  const history = useDraftHistory();
  const { draft } = history;
  const [advanced, setAdvanced] = useState(() => preference("advanced", "false") === "true");
  const [personal, setPersonal] = useState(false);
  const [recovery, setRecovery] = useState<SavedExercise>();
  const [storageReady, setStorageReady] = useState(false);
  const [storageError, setStorageError] = useState("");
  const [digits, setDigits] = useState(() => { const n=Number(preference("digits","2")); return Number.isInteger(n) && n>=0 && n<=10 ? n : 2; });
  const [currency, setCurrency] = useState(() => preference("currency","$"));
  const [locale, setLocale] = useState(() => preference("locale","es-BO") === "en-US" ? "en-US" : "es-BO");
  configurePresentation(digits,currency,locale);
  const [result, setResult] = useState<SolveResponse>();
  const [revision, setRevision] = useState(0);
  const [formVersion, setFormVersion] = useState(0);
  const [live, setLive] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [exercise, setExercise] = useState<Exercise>();
  const [dialog, setDialog] = useState<Dialog>();
  const [symbol, setSymbol] = useState("");
  const abort = useRef<AbortController>();
  const sequence = useRef(0);
  const demoSequence = useRef(0);
  const dictionary = useResource<DictionaryEntry[]>("/api/dictionary");
  const formulas = useResource<Formula[]>("/api/formulas");
  const library = useResource<ExerciseSummary[]>("/api/exercises");
  const selectTheme = (value: Theme) => { setTheme(value); savePreference("theme", value); };
  useEffect(() => { document.body.dataset.theme = theme; }, [theme]);
  useEffect(() => { savePreference("advanced", String(advanced)); }, [advanced]);
  useEffect(() => { void db.exercises.get("autosave").then(saved => { if (saved) { validateSaved(saved); setRecovery(saved); } else setStorageReady(true); }).catch(() => { setStorageError("No se pudo recuperar la sesión local."); setStorageReady(true); }); }, []);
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
    if (!immediate && (!live || !hasData(draft))) return;
    const timer = window.setTimeout(() => void run(draft), immediate ? 0 : 300);
    return () => window.clearTimeout(timer);
  }, [draft, live, manual]);
  useEffect(() => () => { abort.current?.abort(); }, []);
  const change = (next: Draft) => {
    cancel();
    demoSequence.current++;
    setBusy(false); setError(""); setResult(undefined);
    history.change(next);
    if (next.mode !== "simple") setAdvanced(true);
  };
  const clear = () => { demoSequence.current++; change(emptyDraft()); setExercise(undefined); setFormVersion(previous => previous + 1); };
  const load = (entry: Exercise, input: SolveInput) => {
    if (input.mode !== "simple") setAdvanced(true);
    change(exerciseDraft(input));
    setExercise(entry); setDialog(undefined);
    setFormVersion(previous => previous + 1);
    setManual(previous => previous + 1);
    document.getElementById("calculadora")?.scrollIntoView({ block: "start" });
  };
  const demo = async () => {
    const version = ++demoSequence.current;
    try {
      const entry = await request<Exercise>("/api/exercises/r-1");
      if (version === demoSequence.current) load(entry, entry.input);
    } catch {
      if (version === demoSequence.current) {
        setError("Sin conexión con la biblioteca. Puedes conservar tus datos e intentarlo de nuevo.");
        document.getElementById("calculadora")?.scrollIntoView({ block: "start" });
      }
    }
  };
  const open = (name: Dialog) => { setSymbol(""); setDialog(name); };
  const help = (key: string) => { setSymbol(key); setDialog("dictionary"); };
  return <div className="shell">
    <Navigation theme={theme} onTheme={selectTheme} open={open} />
    <Container as="main" fluid className="main" id="inicio">
      <Hero demo={() => void demo()} />
      <Modules library={() => open("library")} />
      <div className="section-head" id="calculadora">
        <h2>Mesa de análisis financiero</h2><Button className="soft" onClick={() => void demo()}><Icon name="stars" /> Cargar demo</Button>
      </div>
      {exercise && <p className="muted exercise-caption"><strong>{exercise.title}</strong> · p. {exercise.page}. {exercise.description}</p>}
      <div className="d-flex flex-wrap gap-2 align-items-center mb-3">
        <Form.Check type="switch" id="advanced-mode" label="Modo avanzado" checked={advanced} onChange={e => setAdvanced(e.target.checked)} />
        <Button className="soft" disabled={!history.canUndo} onClick={() => { cancel(); setBusy(false); setError(""); setResult(undefined); history.undo(); }}>Deshacer</Button>
        <Button className="soft" disabled={!history.canRedo} onClick={() => { cancel(); setBusy(false); setError(""); setResult(undefined); history.redo(); }}>Rehacer</Button>
        <Button className="soft" onClick={() => setPersonal(true)}>Mis ejercicios</Button>
      </div>
      {storageError && <Alert variant="warning">{storageError}</Alert>}
      <Accordion className="solver-accordion mb-3"><Accordion.Item eventKey="display"><Accordion.Header>Presentación y funcionamiento local</Accordion.Header><Accordion.Body>
        <div className="fields"><Form.Group controlId="display-digits"><Form.Label>Decimales visibles (0–10)</Form.Label><Form.Control type="number" min={0} max={10} value={digits} onChange={e => { const n=Number(e.target.value); if (Number.isInteger(n) && n>=0 && n<=10) { setDigits(n); savePreference("digits",String(n)); } }} /></Form.Group>
        <Form.Group controlId="display-currency"><Form.Label>Símbolo monetario</Form.Label><Form.Select value={currency} onChange={e => { setCurrency(e.target.value); savePreference("currency",e.target.value); }}>{["$","Bs","USD","u.m."].map(value => <option key={value}>{value}</option>)}</Form.Select></Form.Group>
        <Form.Group controlId="display-locale"><Form.Label>Formato numérico</Form.Label><Form.Select value={locale} onChange={e => { setLocale(e.target.value); savePreference("locale",e.target.value); }}><option value="es-BO">Bolivia · 1.500,25</option><option value="en-US">Internacional · 1,500.25</option></Form.Select></Form.Group></div>
        <p className="muted">La presentación conserva la precisión interna. El símbolo no convierte monedas. Motor {ENGINE_VERSION} · resolución mediante API local. Los ejercicios guardados permanecen en este navegador. Sin la API puedes recuperar y editar datos, pero resolver requiere reconexión. La recarga de la interfaz requiere el servidor local.</p>
      </Accordion.Body></Accordion.Item></Accordion>
      {recovery && <Alert variant="info">Hay una sesión guardada en este dispositivo. <Button className="soft" onClick={() => { change(validateSaved(recovery)); setAdvanced(recovery.advanced); setRecovery(undefined); setStorageReady(true); }}>Recuperar sesión</Button> <Button className="soft" onClick={() => { setRecovery(undefined); setStorageReady(true); }}>Empezar vacío</Button></Alert>}
      <div className="workspace">
        <Calculator key={formVersion} advanced={advanced} draft={draft} change={change} onSolve={() => setManual(previous => previous + 1)} onClear={clear}
          live={live} onLive={value => { if (!value) { cancel(); if (busy) setResult(undefined); setBusy(false); } setLive(value); }}
          busy={busy} error={error} dictionary={dictionary.data} onHelp={help} conflict={result?.status === "inconsistent"} />
        <Results result={result} theme={theme} unit={draft.paymentPeriod ? periodLabels[draft.paymentPeriod] : ""} revision={revision} onHelp={help} updating={busy} advanced={advanced}
          onFix={(key, value) => change({ ...draft, known: { ...draft.known, [key]: String(key === "i" ? value * 100 : value) } })}
          focusField={key => { setAdvanced(true); setTimeout(() => document.getElementById("known-" + key)?.focus(), 0); }} />
      </div>
      <Suspense fallback={<p>Cargando herramientas…</p>}><AdvancedTools draft={draft} result={result} change={change} theme={theme} /></Suspense>
    </Container>
    {personal && <Suspense fallback={<p role="status">Cargando biblioteca personal…</p>}><PersonalLibrary draft={draft} advanced={advanced} onClose={() => setPersonal(false)} onLoad={(next, mode) => { change(next); setAdvanced(mode); setExercise(undefined); setFormVersion(v => v+1); }} /></Suspense>}
    {dialog && <Resources key={dialog + symbol} dialog={dialog} symbol={symbol} onClose={() => setDialog(undefined)} onLoad={load}
      dictionary={dictionary} formulas={formulas} library={library} />}
  </div>;
}

createRoot(document.getElementById("root")!).render(<App />);
