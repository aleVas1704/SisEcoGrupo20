import { useEffect, useState } from "react";
import { Alert, Button, Form, ListGroup, Modal } from "react-bootstrap";
import { db, validateSaved, type SavedExercise } from "./storage";
import type { Draft } from "./Calculator";

export default function PersonalLibrary({ draft, advanced, onLoad, onClose }: { draft: Draft; advanced: boolean; onLoad: (draft: Draft, advanced: boolean) => void; onClose: () => void }) {
  const [items, setItems] = useState<SavedExercise[]>([]), [title, setTitle] = useState("Mi ejercicio"), [query, setQuery] = useState("");
  const [favorites, setFavorites] = useState(false), [oldest, setOldest] = useState(false), [message, setMessage] = useState("");
  const [deleting, setDeleting] = useState("");
  async function refresh() { setItems((await db.exercises.toArray()).filter(item => item.id !== "autosave")); }
  async function act(action: () => Promise<unknown>) { try { await action(); await refresh(); setMessage("Biblioteca actualizada en este dispositivo."); } catch { setMessage("No se pudo acceder al almacenamiento local. Conserva una copia JSON."); } }
  useEffect(() => { void act(refresh); }, []);
  return <Modal show onHide={onClose} size="lg" scrollable contentClassName="panel dialog" aria-labelledby="personal-title">
    <Modal.Header closeButton><Modal.Title id="personal-title">Mis ejercicios</Modal.Title></Modal.Header>
    <Modal.Body>
      <p className="muted">Biblioteca personal local, separada del catálogo del libro. El nombre también se utiliza para renombrar.</p>
      <Form.Control aria-label="Nombre del ejercicio" value={title} maxLength={200} onChange={e => setTitle(e.target.value)} />
      <Button className="primary my-2" disabled={!title.trim()} onClick={() => void act(() => db.exercises.put({ id: crypto.randomUUID(), version: 1, title: title.trim(), updated: Date.now(), favorite: 0, draft, advanced }))}>Guardar ejercicio actual</Button>
      <Form.Control aria-label="Buscar mis ejercicios" placeholder="Buscar por nombre" value={query} onChange={e => setQuery(e.target.value)} />
      <Form.Check id="personal-favorites" label="Solo favoritos" checked={favorites} onChange={e => setFavorites(e.target.checked)} />
      <Form.Check id="personal-oldest" label="Más antiguos primero" checked={oldest} onChange={e => setOldest(e.target.checked)} />
      {message && <Alert variant="info" role="status">{message}</Alert>}
      <ListGroup>{items.filter(item => item.title.toLowerCase().includes(query.toLowerCase()) && (!favorites || item.favorite)).sort((a,b) => (oldest ? 1 : -1) * (a.updated-b.updated)).map(item => <ListGroup.Item key={item.id}>
        <strong>{item.title}</strong><p className="muted">{new Date(item.updated).toLocaleString("es-BO")}</p>
        <div className="d-flex flex-wrap gap-2">
          <Button className="soft" onClick={() => { try { onLoad(validateSaved(item), item.advanced); onClose(); } catch { setMessage("El ejercicio guardado no es válido."); } }}>Recuperar</Button>
          <Button className="soft" onClick={() => void act(() => db.exercises.put({ ...item, id: crypto.randomUUID(), title: item.title + " · copia", updated: Date.now() }))}>Duplicar</Button>
          <Button className="soft" disabled={!title.trim()} onClick={() => void act(() => db.exercises.update(item.id, { title: title.trim(), updated: Date.now() }))}>Renombrar</Button>
          <Button className="soft" aria-pressed={!!item.favorite} onClick={() => void act(() => db.exercises.update(item.id, { favorite: item.favorite ? 0 : 1 }))}>Favorito</Button>
          <Button className="soft" onClick={() => setDeleting(item.id)}>Eliminar</Button>
          {deleting === item.id && <><Button variant="danger" onClick={() => void act(() => db.exercises.delete(item.id))}>Confirmar eliminación</Button><Button className="soft" onClick={() => setDeleting("")}>Cancelar</Button></>}
        </div>
      </ListGroup.Item>)}</ListGroup>
    </Modal.Body>
  </Modal>;
}
