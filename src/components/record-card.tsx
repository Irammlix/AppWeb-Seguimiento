import Link from 'next/link'
import { deleteRecord, reviewRecord } from '@/app/registros/actions'
import { LABELS, REVIEW } from '@/lib/domain/constants'
import type { RecordRow } from '@/lib/domain/types'
import { ActionForm } from './action-form'
import { ConfirmButton } from './confirm-button'

export type ListedRecord = RecordRow & {
  evidence_url: string | null; notes: string | null; review_status: (typeof REVIEW)[number]; review_comment: string | null; version: number
}

export function RecordCard({ record: r, author, own, captain }: { record: ListedRecord; author: string; own: boolean; captain: boolean }) {
  return (
    <article className="card record">
      <strong>{r.name}</strong>
      <div className="muted">
        {author} · {LABELS.kind[r.kind]} · {LABELS.platform[r.platform]} · {LABELS.category[r.category]}
        {r.difficulty && ` · ${LABELS.difficulty[r.difficulty]}`}{r.help && ` · ${LABELS.help[r.help]}`} · {r.done_on}
      </div>
      {r.notes && <p>{r.notes}</p>}
      <p className="row actions">
        {r.evidence_url && <a className="chip" href={r.evidence_url} target="_blank" rel="noopener noreferrer">Evidencia</a>}
        {r.capture_path && <a className="chip" href={`/evidencia/reto/${r.id}`} target="_blank" rel="noopener noreferrer">Ver captura</a>}
        {!r.evidence_url && !r.capture_path && <span className="muted">sin evidencia</span>}
        <span className="muted">{LABELS.review[r.review_status]}</span>
      </p>
      {r.review_comment && <p className="error">{r.review_comment}</p>}
      {own && (
        <div className="row">
          <Link className="chip" href={`/registros/${r.id}`}>Editar</Link>
          <form action={deleteRecord}>
            <input type="hidden" name="id" value={r.id} />
            <ConfirmButton message={`¿Borrar "${r.name}"?`}>Borrar</ConfirmButton>
          </form>
        </div>
      )}
      {captain && !own && (
        <ActionForm action={reviewRecord} className="row">
          <input type="hidden" name="id" value={r.id} />
          <input type="hidden" name="version" value={r.version} />
          <label>Revisión<select name="status" defaultValue={r.review_status}>{REVIEW.map((s) => <option key={s} value={s}>{LABELS.review[s]}</option>)}</select></label>
          <label>Comentario<input name="comment" maxLength={500} defaultValue={r.review_comment ?? ''} /></label>
          <button className="secondary">Guardar revisión</button>
        </ActionForm>
      )}
    </article>
  )
}
