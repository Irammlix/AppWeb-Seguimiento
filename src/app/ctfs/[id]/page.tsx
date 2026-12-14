import Link from 'next/link'
import { notFound } from 'next/navigation'
import { z } from 'zod'
import { ActionForm } from '@/components/action-form'
import { ConfirmButton } from '@/components/confirm-button'
import { CtfFields } from '@/components/ctf-fields'
import { requireMember } from '@/lib/session'
import { createClient } from '@/lib/supabase/server'
import { deleteCtf, saveCtf, setParticipants } from '../actions'

export default async function CtfPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireMember()
  const { id } = await params
  if (!z.uuid().safeParse(id).success) notFound()
  const supabase = await createClient()
  const [{ data: ctf }, { data: participants }, { data: members }, { data: records }] = await Promise.all([
    supabase.from('ctfs').select('*').eq('id', id).maybeSingle(),
    supabase.from('ctf_participants').select('member_id').eq('ctf_id', id),
    supabase.from('profiles').select('id, display_name, active').order('display_name'),
    supabase.from('records').select('id, name, author_id, evidence_url, capture_path').eq('ctf_id', id).order('name'),
  ])
  if (!ctf) notFound()
  const joined = new Set(participants?.map((p) => p.member_id))
  const names = new Map(members?.map((m) => [m.id, m.display_name]))
  return (
    <>
      <h1>{ctf.name}</h1>
      {ctf.url && <p><a href={ctf.url} target="_blank" rel="noopener noreferrer">Página del CTF</a></p>}
      <section className="panel">
      <h2>Retos resueltos</h2>
      <p><Link href={`/registrar?ctf=${ctf.id}`}>Registrar un reto de este CTF</Link></p>
      <ul className="list">
        {records?.map((r) => (
          <li key={r.id}>{r.name} <span className="muted">· {names.get(r.author_id)}</span>{' '}
            {r.evidence_url && <a href={r.evidence_url} target="_blank" rel="noopener noreferrer">Evidencia</a>}{r.capture_path && <> <a href={`/evidencia/reto/${r.id}`} target="_blank" rel="noopener noreferrer">Ver captura</a></>}{!r.evidence_url && !r.capture_path && <span className="muted">sin evidencia</span>}</li>
        ))}
      </ul>
      </section>
      <section className="panel">
      <h2>Participantes</h2>
      <ActionForm action={setParticipants} className="narrow">
        <input type="hidden" name="ctf" value={ctf.id} />
        {members?.filter((m) => m.active || joined.has(m.id)).map((m) => (
          <label key={m.id} style={{ display: 'flex', gap: '.5rem' }}>
            <input type="checkbox" name="member" value={m.id} defaultChecked={joined.has(m.id)} />{m.display_name}
          </label>
        ))}
        <button>Guardar participantes</button>
      </ActionForm>
      </section>
      <section className="panel">
      <h2>Datos y resultado</h2>
      <div>
        <ActionForm action={saveCtf} className="grid">
          <input type="hidden" name="id" value={ctf.id} />
          <CtfFields values={ctf} />
        </ActionForm>
        {me.role === 'capitana' && (
          <ActionForm action={deleteCtf}>
            <input type="hidden" name="id" value={ctf.id} />
            <ConfirmButton message={`¿Borrar "${ctf.name}"?`}>Borrar CTF</ConfirmButton>
          </ActionForm>
        )}
      </div>
      </section>
    </>
  )
}
