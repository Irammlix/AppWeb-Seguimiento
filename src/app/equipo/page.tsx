import { SkillBars } from '@/components/skill-bars'
import { LABELS, type Category } from '@/lib/domain/constants'
import { todayLima } from '@/lib/domain/dates'
import { teamMap } from '@/lib/domain/skill-map'
import { loadTeamData } from '@/lib/queries'
import { requireMember } from '@/lib/session'
import { createClient } from '@/lib/supabase/server'

export default async function TeamPage() {
  await requireMember()
  const supabase = await createClient()
  const [{ records, ctfs }, { data: members }] = await Promise.all([
    loadTeamData(),
    supabase.from('profiles').select('id, display_name, username, real_name, primary_specialty, secondary_specialty').eq('active', true).order('display_name'),
  ])
  const names = new Map(members?.map((m) => [m.id, m.display_name]))
  const map = teamMap(records)
  const year = todayLima().slice(0, 4)
  const competitions = ctfs.filter((c) => c.format !== 'simulacro' && c.starts_on.startsWith(year)).length
  const values = Object.fromEntries(map.map((c) => [c.category, c.total])) as Record<Category, number>
  const strongest = Object.fromEntries(map.flatMap((c) => (c.strongest && names.has(c.strongest) ? [[c.category, `la más fuerte: ${names.get(c.strongest)}`]] : [])))
  const gaps = map.filter((c) => c.gap)
  return (
    <>
      <h1>Equipo</h1>
      <div className="cards"><div className="card"><div>CTFs este año</div><div className="big">{competitions}</div></div></div>
      <section className="panel">
        <h2>Mapa de habilidades</h2>
        <SkillBars values={values} notes={strongest} />
      </section>
      <section className="panel">
        <h2>Huecos</h2>
        <p>{gaps.length ? gaps.map((c) => LABELS.category[c.category]).join(', ') : 'Ninguna categoría está en cero.'}</p>
      </section>
      <section className="panel scroll">
        <h2>Especialidades</h2>
        <table>
          <thead><tr><th>Integrante</th><th>Principal</th><th>Secundaria</th></tr></thead>
          <tbody>
            {members?.map((m) => (
              <tr key={m.id}>
                <td>{m.username && <strong className="mono">{m.username} </strong>}<span className={m.username ? 'muted' : undefined}>{m.display_name}{m.real_name && ` · ${m.real_name}`}</span></td>
                <td>{m.primary_specialty ? LABELS.category[m.primary_specialty as Category] : '—'}</td>
                <td>{m.secondary_specialty ? LABELS.category[m.secondary_specialty as Category] : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  )
}
