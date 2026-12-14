import { requireCaptain } from '@/lib/session'
import { createClient } from '@/lib/supabase/server'
import { setActive } from './actions'
import { InviteForm, ResetForm } from './forms'

export default async function AdminPage() {
  const captain = await requireCaptain()
  const supabase = await createClient()
  const [{ data: members }, { data: history }] = await Promise.all([
    supabase.from('profiles').select('id, display_name, role, active').order('display_name'),
    supabase.from('audit_log').select('id, at, actor, table_name, action, old, new').order('id', { ascending: false }).limit(100),
  ])
  const names = new Map(members?.map((m) => [m.id, m.display_name]))
  return (
    <>
      <h1>Administración</h1>
      <section className="panel">
        <h2>Invitar</h2>
        <InviteForm />
      </section>
      <section className="panel scroll">
        <h2>Integrantes</h2>
        <table>
          <tbody>
            {members?.map((m) => (
              <tr key={m.id}>
                <td>{m.display_name}{m.role === 'capitana' && ' (capitana)'}</td>
                <td>{m.active ? 'Activa' : 'Desactivada'}</td>
                <td>
                  {m.id !== captain.id && (
                    <div className="row">
                      <form action={setActive}>
                        <input type="hidden" name="member" value={m.id} />
                        <input type="hidden" name="active" value={String(!m.active)} />
                        <button className="secondary">{m.active ? 'Desactivar' : 'Reactivar'}</button>
                      </form>
                      <ResetForm member={m.id} />
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="panel scroll">
        <h2>Historial de cambios</h2>
        <table>
          <thead><tr><th>Cuándo</th><th>Quién</th><th>Qué</th><th>Detalle</th></tr></thead>
          <tbody>
            {history?.map((h) => (
              <tr key={h.id}>
                <td>{new Date(h.at).toLocaleString('es-PE', { timeZone: 'America/Lima' })}</td>
                <td>{h.actor ? names.get(h.actor) ?? h.actor : 'Sistema'}</td>
                <td>{h.action} · {h.table_name}</td>
                <td><details><summary>Ver</summary><code>{JSON.stringify({ antes: h.old, despues: h.new })}</code></details></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  )
}
