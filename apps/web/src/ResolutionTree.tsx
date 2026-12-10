import { useMemo, useState } from "react";
import { Background, Controls, ReactFlow, Position, type Node, type Edge } from "@xyflow/react";
import { Button } from "react-bootstrap";
import type { SolveResponse } from "@ecoseries/contracts";
import { MathText } from "./shared";
import "@xyflow/react/dist/style.css";

export function buildGraph(result: SolveResponse) {
  const nodes: Node[] = [], edges: Edge[] = [];
  const latest = new Map<string, string>();
  Object.entries(result.known).forEach(([key, value], index) => {
    const id = "input-" + key; latest.set(key, id);
    nodes.push({ id, position: { x: index * 190, y: 0 }, data: { label: key + " = " + value, step: 0 } });
  });
  for (const step of result.steps) {
    const id = "step-" + step.number;
    nodes.push({ id, position: { x: 240, y: step.number * 160 }, data: { label: step.number + ". " + step.title, step: step.number } });
    // One node groups simultaneous constraints. External input labels come directly
    // from the executed step, never from an assumed mathematical relationship.
    step.inputs.forEach((key, index) => {
      let source = latest.get(key);
      if (!source) {
        source = "source-" + step.number + "-" + index;
        nodes.push({ id: source, position: { x: -200-index*190, y: step.number*160 }, data: { label: key, step: 0 } });
      }
      edges.push({ id: source + "-" + id, source, target: id });
    });
    Object.entries(step.outputs).forEach(([key, value], index) => {
      const output = id + "-" + key;
      nodes.push({ id: output, position: { x: 520+index*190, y: step.number*160 }, data: { label: key + " = " + Number(value.toPrecision(8)), step: step.number } });
      edges.push({ id: id+output, source: id, target: output }); latest.set(key, output);
    });
  }
  result.warnings.forEach((warning, index) => nodes.push({ id: "warning-"+index, position: { x: index*220, y: (result.steps.length+1)*160 }, data: { label: warning.message, step: 0 } }));
  return { nodes, edges };
}
export default function ResolutionTree({ result }: { result: SolveResponse }) {
  const graph = useMemo(() => buildGraph(result), [result]);
  const [selected, setSelected] = useState<string>();
  const node = graph.nodes.find(item => item.id === selected);
  const step = result.steps.find(item => item.number === node?.data.step);
  return <>
    <div style={{ height: 450 }} className="resolution-tree" aria-label="Árbol de resolución">
      <ReactFlow nodes={graph.nodes.map(item => ({ ...item, sourcePosition: Position.Right, targetPosition: Position.Left }))} edges={graph.edges.map(edge => ({ ...edge, animated: false, style: { stroke: edge.source === selected || edge.target === selected ? "var(--b)" : "var(--muted)", strokeWidth: edge.source === selected || edge.target === selected ? 3 : 1 } }))} fitView nodesDraggable={false} nodesConnectable={false} onNodeClick={(_, item) => setSelected(item.id)} minZoom={.1}>
        <Background /><Controls showInteractive={false} />
      </ReactFlow>
    </div>
    {step && <div><p>{step.explanation}</p><MathText latex={step.formula} /><Button className="soft" onClick={() => document.getElementById("step-" + step.number)?.scrollIntoView({ block: "center" })}>Ir al paso {step.number}</Button></div>}
  </>;
}
