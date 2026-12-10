import { useRef, useState } from "react";
import { emptyDraft, type Draft } from "./Calculator";

export function useDraftHistory() {
  const [draft, setDraft] = useState(emptyDraft);
  const past = useRef<Draft[]>([]), future = useRef<Draft[]>([]);
  const last = useRef({ key: "", time: 0 });
  function change(next: Draft) {
    const differing = Object.keys(next).filter(key => JSON.stringify(next[key as keyof Draft]) !== JSON.stringify(draft[key as keyof Draft]));
    const group = differing[0];
    const fields = group && typeof next[group as keyof Draft] === "object"
      ? Object.keys(next[group as keyof Draft] ?? {}).filter(key => JSON.stringify((next[group as keyof Draft] as Record<string, unknown>)[key]) !== JSON.stringify((draft[group as keyof Draft] as Record<string, unknown>)[key])) : [];
    const key = differing.length === 1 && fields.length === 1 ? group + "." + fields[0] : crypto.randomUUID();
    if (last.current.key !== key || Date.now() - last.current.time > 750) past.current = [...past.current, draft].slice(-50);
    last.current = { key, time: Date.now() }; future.current = []; setDraft(next);
  }
  function undo() { const previous = past.current.pop(); if (previous) { future.current.push(draft); setDraft(previous); last.current.key = ""; } }
  function redo() { const next = future.current.pop(); if (next) { past.current.push(draft); setDraft(next); last.current.key = ""; } }
  return { draft, change, undo, redo, canUndo: past.current.length > 0, canRedo: future.current.length > 0 };
}
