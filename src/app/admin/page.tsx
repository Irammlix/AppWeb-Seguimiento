import { SeeAll } from '@/components/see-all'
import { describeChange, type Change } from '@/lib/domain/history'
import { requireCaptain } from '@/lib/session'
import { createClient } from '@/lib/supabase/server'
import { setActive } from './actions'
import { InviteForm, ResetForm } from './forms'

const when = new Intl.DateTimeFormat('es-PE', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Lima' })

export default async function AdminPage() {
  const captain = await requireCaptain()
  const supabase = await createClient()
  const [{ data: members, error }, history] = await Promise.all([
    supabase.from('profiles').select('id, display_name, role, active').order('display_name'),
    supabase.from('audit_log').select('id, at, actor, table_name, action, old, new').order('id', { ascending: false }).limit(100),
  ])
  if (error || history.error) throw new Error('No se pudo cargar la administración')
  const names = new Map(members.map((m) => [m.id, m.display_name]))

  const people = members.map((m) => (
    <li key={m.id} className="manage">
      <div className="who-is">
        <b>{m.display_name}</b>
        <div className="muted">{m.role === 'capitana' && 'Capitana, '}{m.active ? 'activa' : 'desactivada'}</div>
      </div>
      {m.id !== captain.id && (
        <>
          <form action={setActive}>
            <input type="hidden" name="member" value={m.id} />
            <input type="hidden" name="active" value={String(!m.active)} />
            <button className="secondary">{m.active ? 'Desactivar' : 'Reactivar'}</button>
          </form>
          <ResetForm member={m.id} />
        </>
      )}
    </li>
  ))
  const changes = history.data.map((h) => (
    <li key={h.id} className="change">
      <span><b>{h.actor ? names.get(h.actor) ?? 'Alguien' : 'Sistema'}</b> {describeChange(h as Change)}</span>
      <span className="muted">{when.format(new Date(h.at))}</span>
    </li>
  ))

  return (
    <>
      <h1>Administración</h1>
      <section className="panel">
        <h2>Invitar</h2>
        <InviteForm />
      </section>
      <section className="panel">
        <h2>Integrantes</h2>
        <ul className="list" aria-label="Integrantes">{people.slice(0, 5)}</ul>
        {people.length > 5 && <SeeAll title="Todas las integrantes" label="Ver todas" className="list" items={people} names={members.map((m) => m.display_name)} />}
      </section>
      <section className="panel">
        <h2>Historial de cambios</h2>
        {!changes.length && <p className="muted">Todavía no hay cambios.</p>}
        <ul className="list">{changes.slice(0, 5)}</ul>
        {changes.length > 5 && <SeeAll title="Historial de cambios" label="Ver historial" className="list" items={changes} />}
      </section>
    </>
  )
}
