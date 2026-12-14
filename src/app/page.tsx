import Link from 'next/link'
import { SignalCards } from '@/components/signals'
import { SkillBars } from '@/components/skill-bars'
import { getUpcomingEvents } from '@/lib/ctftime'
import { LABELS } from '@/lib/domain/constants'
import { todayLima } from '@/lib/domain/dates'
import { monthSummary, progressSignals } from '@/lib/domain/progress'
import { skillMap } from '@/lib/domain/skill-map'
import { loadTeamData } from '@/lib/queries'
import { requireMember } from '@/lib/session'

export default async function HomePage() {
  const me = await requireMember()
  const [{ records, ctfs }, upcoming] = await Promise.all([loadTeamData(), getUpcomingEvents()])
  // La pantalla de inicio compara a cada una consigo misma: aquí no salen las demás.
  const mine = records.filter((r) => r.author_id === me.id)
  const today = todayLima()
  const month = monthSummary(mine, me.id, today)
  const recent = mine.toSorted((a, b) => b.done_on.localeCompare(a.done_on)).slice(0, 5)
  return (
    <>
      <h1>Hola, {me.display_name}</h1>
      {!mine.length && <p><Link href="/registrar">Registrar mi primer reto</Link></p>}
      <div className="cards">
        <div className="card"><div>Retos este mes</div><div className="big" data-testid="this-month">{month.thisMonth}</div><div className="muted">Mes anterior: {month.lastMonth}</div></div>
      </div>
      <h2>¿Estoy avanzando?</h2>
      <SignalCards signals={progressSignals(mine, ctfs, me.id, today)} />
      <h2>Mis categorías</h2>
      <SkillBars values={skillMap(mine)} />
      <h2>Recientes</h2>
      <ul>{recent.map((r) => <li key={r.id}>{r.name} <span className="muted">· {LABELS.category[r.category]} · {r.done_on}</span></li>)}</ul>
      <h2>Próximos CTFs</h2>
      {!upcoming.ok && <p className="muted">CTFtime no responde ahora.</p>}
      <ul>{upcoming.ok && upcoming.events.slice(0, 5).map((e) => <li key={e.id}><a href={e.url} target="_blank" rel="noopener noreferrer">{e.name}</a> <span className="muted">· {e.startsOn}</span></li>)}</ul>
    </>
  )
}
