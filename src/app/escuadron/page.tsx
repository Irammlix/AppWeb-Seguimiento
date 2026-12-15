import Link from 'next/link'
import { ActivityFeed, Photo, type Face } from '@/components/activity-feed'
import { Contributions } from '@/components/contributions'
import { SeeAll } from '@/components/see-all'
import { SkillBars } from '@/components/skill-bars'
import { activity } from '@/lib/domain/activity'
import { todayLima } from '@/lib/domain/dates'
import { streak } from '@/lib/domain/guide'
import { ranking, teamGoal } from '@/lib/domain/points'
import { skillMap } from '@/lib/domain/skill-map'
import { loadMembers, loadTeamData } from '@/lib/queries'
import { requireMember } from '@/lib/session'

export default async function SquadPage() {
  const me = await requireMember()
  const [members, team] = await Promise.all([loadMembers(), loadTeamData()])
  const today = todayLima()
  // Las desactivadas no aparecen ni cuentan.
  const active = new Set(members.map((m) => m.id))
  const records = team.records.filter((r) => active.has(r.author_id))
  const modules = team.modules.filter((m) => active.has(m.member_id))
  const faces = new Map<string, Face>(members.map((m) => [m.id, { id: m.id, name: m.username ?? m.display_name, username: m.username, hasAvatar: m.has_avatar }]))
  const dates = new Map(members.map((m) => [m.id, [
    ...records.filter((r) => r.author_id === m.id).map((r) => r.done_on),
    ...modules.filter((x) => x.member_id === m.id).map((x) => x.done_on),
  ]]))
  const goal = teamGoal(records, today)
  const missing = goal.goal - goal.done
  const events = activity(records, modules).slice(0, 5)
  const table = ranking(members.map((m) => m.id), records, today)
  const places = table.map(({ memberId, points, place }) => {
    const face = faces.get(memberId)!
    const days = streak(dates.get(memberId)!, today)
    const row = (
      <>
        <b className={place === 1 ? 'first' : undefined}>{place}</b>
        <Photo face={face} />
        <span className="nick">{face.name}</span>
        <span className="num streak">{days} {days === 1 ? 'día' : 'días'}</span>
        <b className="num">{points}</b>
      </>
    )
    const className = `rank ${memberId === me.id ? 'you' : ''}`
    return (
      <li key={memberId}>
        {face.username ? <Link className={className} href={`/escuadron/${face.username}`}>{row}</Link> : <div className={className}>{row}</div>}
      </li>
    )
  })

  const mine = table.findIndex((r) => r.memberId === me.id)

  return (
    <>
      <h1>Escuadrón</h1>
      <section className="panel goal">
        <h2>Meta del equipo esta semana: {goal.done} de {goal.goal} retos</h2>
        <div className="bar"><i style={{ width: `${Math.min(100, (goal.done / goal.goal) * 100)}%` }} /></div>
        <div className="muted">{missing > 0 ? `Faltan ${missing} y ${goal.daysLeft === 1 ? 'queda 1 día' : `quedan ${goal.daysLeft} días`}.` : 'Meta cumplida.'}</div>
      </section>
      <div className="pair even">
        <section className="panel">
          <h2>Clasificación de la semana</h2>
          <div className="muted">Se reinicia los lunes. Presiona un nombre para ver su perfil.</div>
          <div className="rank head" aria-hidden="true"><span /><span /><span /><span className="num streak">Racha</span><span className="num">Puntos</span></div>
          <ol className="list" aria-label="Clasificación">{places.slice(0, 5)}</ol>
          {mine >= 5 && <ol className="list own" start={mine + 1} aria-label="Tu puesto">{places[mine]}</ol>}
          {places.length > 5 && (
            <SeeAll title="Todo el escuadrón" label="Ver todo el escuadrón" className="list" items={places} names={table.map((r) => faces.get(r.memberId)!.name)} />
          )}
        </section>
        <section className="panel">
          <h2>Habilidades del equipo</h2>
          <div className="muted">Puntos de todas, por categoría. Una barra en cero es un hueco.</div>
          <SkillBars values={skillMap(records)} />
        </section>
      </div>
      <section className="panel">
        <h2>Mapa de contribuciones</h2>
        <div className="muted">Cada cuadro es un día y cada columna una semana.</div>
        <Contributions today={today} people={members.map((m) => ({ id: m.id, name: faces.get(m.id)!.name, dates: dates.get(m.id)! }))} />
      </section>
      <section className="panel">
        <h2>Lo último del equipo</h2>
        {events.length ? <ActivityFeed events={events} faces={faces} today={today} /> : <p className="muted">Todavía no hay actividad.</p>}
      </section>
    </>
  )
}
