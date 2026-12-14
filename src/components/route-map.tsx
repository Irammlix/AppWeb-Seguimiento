'use client'
import { useRouter } from 'next/navigation'
import { useRef, useState } from 'react'
import { chooseRoute, completeModule, undoModule } from '@/app/camino/actions'
import { HELPS, LABELS } from '@/lib/domain/constants'
import { ROUTE_IDS, ROUTES, routeProgress, slug, type RouteId } from '@/lib/domain/routes'
import { ActionForm } from './action-form'
import { CaptureInput } from './capture-input'
import { ConfirmButton } from './confirm-button'

type Done = { id: string; module: string; done_on: string; evidence_url: string | null; capture_path: string | null }

const icon = (name: string) => ({ backgroundImage: `url(/modulos/${slug(name)}.svg)` })

/** Serpentina de 5 columnas: la fila par va a la derecha y la impar vuelve. */
function place(i: number, total: number) {
  const row = Math.floor(i / 5)
  const column = row % 2 ? 4 - (i % 5) : i % 5
  const link = i === total - 1 ? 'end' : i % 5 === 4 ? 'down' : row % 2 ? 'left' : 'right'
  return { link, style: { gridRow: row + 1, gridColumn: column + 1 } }
}

export function RouteMap({ route, mine, done }: { route: RouteId; mine: RouteId | null; done: Done[] }) {
  const router = useRouter()
  const bySlug = new Map(done.map((d) => [d.module, d]))
  const { modules } = ROUTES[route]
  const progress = routeProgress(route, new Set(bySlug.keys()))
  const [picked, setPicked] = useState<number | null>(null)
  const selected = picked ?? progress.current ?? modules.length - 1
  const state = (i: number) => (bySlug.has(slug(modules[i])) ? 'done' : i === progress.current ? 'now' : 'todo')
  // En pantallas chicas solo se ve la fila de cinco donde vas, hasta pedir el resto.
  const [all, setAll] = useState(false)
  const start = Math.floor((progress.current ?? modules.length - 1) / 5) * 5
  const extra = (i: number) => (i < start || i >= start + 5 ? 'more' : i === start + 4 ? 'edge' : '')
  const label = { done: 'Completado', now: 'En curso', todo: 'Pendiente' }

  return (
    <>
      <section className="panel">
        <div className="title">
          <h2>Mi ruta en Hack The Box</h2>
          <select aria-label="Ruta que estás mirando" value={route} onChange={(e) => router.push(`/camino?ruta=${e.target.value}`, { scroll: false })}>
            {ROUTE_IDS.map((id) => <option key={id} value={id}>{ROUTES[id].name}</option>)}
          </select>
        </div>
        {route === mine
          ? <p className="muted">Esta es tu ruta actual. Así aparece en tu perfil.</p>
          : (
            <ActionForm action={chooseRoute} className="choose">
              <input type="hidden" name="route" value={route} />
              <span>Estás mirando esta ruta. Todavía no es la tuya.</span>
              <button>Elegir como mi ruta</button>
            </ActionForm>
          )}
        <div className="muted">{progress.done} de {progress.total} módulos</div>
        <div className="bar"><i style={{ width: `${(progress.done / progress.total) * 100}%` }} /></div>
        <ol className={all ? 'map' : 'map short'}>
          {modules.map((name, i) => {
            const { link, style } = place(i, modules.length)
            return (
              <li key={name} className={`${state(i)} ${link} ${extra(i)}`} style={style}>
                <button type="button" aria-pressed={i === selected} aria-label={`${name}, ${label[state(i)]}`} onClick={() => setPicked(i)}>
                  <span className="dot" style={icon(name)}><b>{state(i) === 'done' ? '✓' : i + 1}</b></span>
                  <span className="name">{name}</span>
                  {i === progress.current && <em>Estás aquí</em>}
                </button>
              </li>
            )
          })}
        </ol>
        <button type="button" className="secondary see-more" aria-expanded={all} onClick={() => { setAll(!all); setPicked(null) }}>
          {all ? 'Ver menos' : `Ver toda la ruta (${modules.length} módulos)`}
        </button>
        <div className="muted">Toca un punto para ver su detalle. Nombres tomados de Hack The Box Academy.</div>
      </section>
      <Detail key={modules[selected]} route={route} name={modules[selected]} state={state(selected)} record={bySlug.get(slug(modules[selected]))}
        finished={progress.current === null} />
    </>
  )
}

function Detail({ route, name, state, record, finished }: {
  route: RouteId; name: string; state: 'done' | 'now' | 'todo'; record?: Done; finished: boolean
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  return (
    <section className="panel today" aria-live="polite">
      <span className="art" style={icon(name)} />
      <div>
        <div className="muted">{state === 'now' ? 'Estás en' : state === 'done' ? (finished ? 'Ruta terminada' : 'Completado') : 'Pendiente'}</div>
        <h2 className="large">{name}</h2>
        {state === 'done' && record && (
          <>
            <p className="muted">Terminado el {record.done_on}.</p>
            <div className="row">
              {record.evidence_url && <a className="button" href={record.evidence_url} target="_blank" rel="noopener noreferrer">Ver evidencia</a>}
              {record.capture_path && <a className="button" href={`/evidencia/modulo/${record.id}`} target="_blank" rel="noopener noreferrer">Ver captura</a>}
              {!record.evidence_url && !record.capture_path && <span className="muted">sin evidencia</span>}
              <form action={undoModule}>
                <input type="hidden" name="module" value={record.module} />
                <ConfirmButton message={`¿Quitar la marca de "${name}"?`}>Quitar marca</ConfirmButton>
              </form>
            </div>
          </>
        )}
        {state === 'now' && (
          <>
            <p className="muted">Cuando lo termines, márcalo. Si puedes, añade tu evidencia.</p>
            <button type="button" onClick={() => dialog.current?.showModal()}>Marcar como terminado</button>
            <dialog ref={dialog} aria-label="Marcar módulo como terminado">
              <div className="title">
                <h2>Marcar módulo como terminado</h2>
                <button type="button" className="secondary" onClick={() => dialog.current?.close()}>Cerrar</button>
              </div>
              <ActionForm action={completeModule} className="grid">
                <input type="hidden" name="route" value={route} />
                <input type="hidden" name="module" value={slug(name)} />
                <label>Enlace de evidencia (opcional)<input name="evidence_url" type="url" maxLength={2048} placeholder="https://" /></label>
                <CaptureInput />
                <label>Ayuda usada<select name="help" defaultValue=""><option value="">—</option>{HELPS.map((h) => <option key={h} value={h}>{LABELS.help[h]}</option>)}</select></label>
                <button>Guardar</button>
              </ActionForm>
            </dialog>
          </>
        )}
        {state === 'todo' && <p className="muted">Pendiente. Primero termina el módulo en curso.</p>}
      </div>
    </section>
  )
}
