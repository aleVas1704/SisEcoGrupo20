import { lazy, Suspense, useState } from "react";
import { Accordion, Tab, Tabs } from "react-bootstrap";
import type { SolveResponse } from "@ecoseries/contracts";
import type { Draft } from "./Calculator";
const Scenarios = lazy(() => import("./Scenarios"));
const FlowEditor = lazy(() => import("./FlowEditor"));
const Exchange = lazy(() => import("./Exchange"));
export default function AdvancedTools({ draft, result, change, theme }: { draft: Draft; result: SolveResponse | undefined; change: (draft: Draft) => void; theme: string }) {
  const [open, setOpen] = useState(false);
  return <Accordion className="solver-accordion panel mt-3" onSelect={key => setOpen(key === "tools")}><Accordion.Item eventKey="tools"><Accordion.Header>Herramientas del ejercicio</Accordion.Header><Accordion.Body>
    {open && <Tabs defaultActiveKey="exchange" mountOnEnter transition={false} id="exercise-tools">
      <Tab eventKey="exchange" title="Importar y exportar"><Suspense fallback={<p>Cargando intercambio…</p>}><Exchange draft={draft} result={result} change={change} /></Suspense></Tab>
      <Tab eventKey="flow" title="Editar flujo"><Suspense fallback={<p>Cargando editor…</p>}><FlowEditor draft={draft} result={result} change={change} theme={theme} /></Suspense></Tab>
      <Tab eventKey="scenarios" title="Comparar y analizar"><Suspense fallback={<p>Cargando análisis…</p>}><Scenarios draft={draft} /></Suspense></Tab>
    </Tabs>}
  </Accordion.Body></Accordion.Item></Accordion>;
}
