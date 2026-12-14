import Link from 'next/link'
import { ActionForm } from '@/components/action-form'
import { CtfFields } from '@/components/ctf-fields'
import { getUpcomingEvents } from '@/lib/ctftime'
import { LABELS, type Format } from '@/lib/domain/constants'
import { requireMember } from '@/lib/session'
import { createClient } from '@/lib/supabase/server'
import { addFromCtftime, saveCtf } from './actions'

export default async function CtfsPage() {
  await requireMember()
  const supabase = await createClient()
  const [{ data: ctfs }, upcoming] = await Promise.all([
    supabase.from('ctfs').select('id, name, starts_on, format, place, total_teams, ctftime_id').order('starts_on', { ascending: false }),
    getUpcomingEvents(),
  ])
  const added = new Set(ctfs?.map((c) => c.ctftime_id))
  return (
    <>
      <h1>CTFs</h1>
      <section className="panel">
      <h2>Nuestros CTFs</h2>
      {!ctfs?.length && <p className="muted">Todavía no hay CTFs.</p>}
      <ul className="list">
        {ctfs?.map((c) => (
          <li key={c.id}>
            <Link href={`/ctfs/${c.id}`}>{c.name}</Link>
            <span className="muted"> · {c.starts_on} · {LABELS.format[c.format as Format]}{c.place && ` · puesto ${c.place}${c.total_teams ? ` de ${c.total_teams}` : ''}`}</span>
          </li>
        ))}
      </ul>
      </section>
      <section className="panel">
      <h2>Añadir a mano</h2>
      <ActionForm action={saveCtf} label="Nuevo CTF" className="grid"><CtfFields /></ActionForm>
      </section>
      <section className="panel">
      <h2>Próximos en CTFtime</h2>
      {!upcoming.ok && <p className="muted">CTFtime no responde ahora. Puedes añadir el CTF a mano.</p>}
      <ul className="list">
        {upcoming.ok && upcoming.events.map((e) => (
          <li key={e.id}>
            <a href={e.url} target="_blank" rel="noopener noreferrer">{e.name}</a>
            <span className="muted"> · {e.startsOn} · {LABELS.format[e.format]}</span>{' '}
            {added.has(e.id) ? <span className="ok">Añadido</span> : (
              <form action={addFromCtftime} style={{ display: 'inline' }}>
                <input type="hidden" name="event" value={e.id} />
                <button className="secondary">Añadir</button>
              </form>
            )}
          </li>
        ))}
      </ul>
      </section>
    </>
  )
}
