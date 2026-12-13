import { lazy, Suspense, useState } from "react";
import { Accordion, Tab, Tabs } from "react-bootstrap";
import type { SolveResponse } from "@ecoseries/contracts";
import type { Draft } from "./Calculator";
const Scenarios = lazy(() => import("./Scenarios"));
const Exchange = lazy(() => import("./Exchange"));
export default function AdvancedTools({ draft, result, change }: { draft: Draft; result: SolveResponse | undefined; change: (draft: Draft) => void; theme: string }) {
  const [open, setOpen] = useState(false);
  return <Accordion className="solver-accordion panel mt-3 exercise-tools" onSelect={key => { if (key === "tools") setOpen(true); }}><Accordion.Item eventKey="tools"><Accordion.Header>Herramientas del ejercicio</Accordion.Header><Accordion.Body>
    {open && <Tabs defaultActiveKey="exchange" mountOnEnter transition={false} id="exercise-tools">
      <Tab eventKey="exchange" title="Exportar"><Suspense fallback={<p>Cargando intercambio…</p>}><Exchange draft={draft} result={result} change={change} /></Suspense></Tab>
      <Tab eventKey="scenarios" title="Comparar y analizar"><Suspense fallback={<p>Cargando análisis…</p>}><Scenarios draft={draft} /></Suspense></Tab>
    </Tabs>}
  </Accordion.Body></Accordion.Item></Accordion>;
}
