'use client'
import { useRef, useState } from 'react'

/** Tarjeta de la dueña: el botón abre la edición debajo. */
export function EditableCard({ card, form, startOpen }: { card: React.ReactNode; form: React.ReactNode; startOpen: boolean }) {
  const [open, setOpen] = useState(startOpen)
  return (
    <>
      <section className="panel face-card">
        {card}
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>Editar perfil</button>
      </section>
      <section className="panel editing" hidden={!open}>
        <h2>Editar perfil</h2>
        <div className="muted">Solo tú ves esta parte.</div>
        {form}
        {startOpen && <p role="status" className="ok">Perfil guardado.</p>}
        <button type="button" className="secondary" onClick={() => setOpen(false)}>Cancelar</button>
      </section>
    </>
  )
}

export type Step = { name: string; icon: string; state: 'done' | 'now' | 'todo'; evidence: string | null }

const LABEL = { done: 'Completado', now: 'En curso', todo: 'Pendiente' }

/** Tres módulos a la vista y la ruta entera en una ventana. */
export function RouteSteps({ title, summary, steps }: { title: string; summary: string; steps: Step[] }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const list = (items: Step[]) => (
    <ul className="steps">
      {items.map((s) => (
        <li key={s.name} className={s.state}>
          <span className="face small" style={{ backgroundImage: `url(${s.icon})` }} />
          <div>{s.name}<div className="muted">{LABEL[s.state]}</div></div>
          {s.evidence && <a className="chip" href={s.evidence} target="_blank" rel="noopener noreferrer">Ver</a>}
        </li>
      ))}
    </ul>
  )
  return (
    <section className="panel">
      <div className="title">
        <h2>{title}</h2>
        <button type="button" className="secondary" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>Ver toda la ruta</button>
      </div>
      <div className="muted">{summary}</div>
      {list(steps.slice(0, 3))}
      <dialog ref={dialog} className="window" aria-label={title}>
        <div className="head">
          <div className="title">
            <h2>{title}</h2>
            <button type="button" className="secondary" onClick={() => dialog.current?.close()}>Cerrar</button>
          </div>
          <div className="muted">{summary}</div>
        </div>
        <div className="inside">{list(steps)}</div>
      </dialog>
    </section>
  )
}
