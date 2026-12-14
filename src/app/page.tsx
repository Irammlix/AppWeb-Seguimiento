import Link from 'next/link'
import { CountUp } from '@/components/count-up'
import { Guide } from '@/components/guide'
import { SignalCards } from '@/components/signals'
import { SkillBars } from '@/components/skill-bars'
import { getUpcomingEvents } from '@/lib/ctftime'
import { CATEGORIES, LABELS } from '@/lib/domain/constants'
import { todayLima } from '@/lib/domain/dates'
import { daysUntil, mission, streak } from '@/lib/domain/guide'
import { monthSummary, progressSignals } from '@/lib/domain/progress'
import { skillMap } from '@/lib/domain/skill-map'
import { loadTeamData } from '@/lib/queries'
import { requireMember } from '@/lib/session'

const BLUE_TEAM: string[] = ['logs_siem', 'respuesta_incidentes', 'malware']

export default async function HomePage() {
  const me = await requireMember()
  const [{ records, ctfs }, upcoming] = await Promise.all([loadTeamData(), getUpcomingEvents()])
  // La pantalla de inicio compara a cada una consigo misma: aquí no salen las demás.
  const mine = records.filter((r) => r.author_id === me.id)
  const today = todayLima()
  const month = monthSummary(mine, me.id, today)
  const signals = progressSignals(mine, ctfs, me.id, today)
  const recent = mine.toSorted((a, b) => b.done_on.localeCompare(a.done_on)).slice(0, 5)
  const days = streak(mine, today)
  const doneToday = mine.some((r) => r.done_on === today)
  const next = upcoming.ok ? upcoming.events[0] : undefined
  const { current: alone, previous: before } = signals.autonomy
  const map = skillMap(mine)
  // Las categorías de blue team aparecen cuando ya hay algo en ellas.
  const shown = CATEGORIES.filter((c) => !BLUE_TEAM.includes(c) || map[c] > 0)
  const task = mission(mine, today)
  const lines = [
    doneToday ? 'Hoy cumpliste. Así se entrena.' : 'Así que hoy vienes a entrenar. Demuéstramelo.',
    task,
    days > 1 ? `${days} días seguidos. No me falles hoy.` : 'Una racha empieza con un solo reto.',
    ...(next ? [`En ${daysUntil(next.startsOn, today)} días hay CTF. Llega con hambre.`] : []),
  ]
  return (
    <>
      <section className="hero">
        <div className="identity">
          {me.has_avatar
            // eslint-disable-next-line @next/next/no-img-element -- la foto es privada y pasa por una ruta con sesión
            ? <img className="avatar" src={`/avatar/${me.id}`} alt="Tu foto" />
            : <Link href="/perfil" className="avatar empty" aria-label="Añadir tu foto">tu img</Link>}
          <div>
            <h1>{me.username ?? me.display_name}</h1>
            <div className="muted">{me.real_name ?? 'Completa tu perfil'}{me.primary_specialty && ` · ${LABELS.category[me.primary_specialty]}`}</div>
          </div>
        </div>
        <div className="mission">
          <small>MISIÓN DE HOY</small>
          <div>{task}</div>
          <Link className="button" href="/registrar">{mine.length ? 'Ya lo resolví' : 'Registrar mi primer reto'}</Link>
        </div>
        <Guide lines={lines} celebrate={doneToday} />
      </section>
      <div className="cards kpis">
        <div className="card"><div>Retos del mes</div><CountUp value={month.thisMonth} testId="this-month" /><div className="muted">antes {month.lastMonth}</div></div>
        <div className="card"><div>Sin ayuda</div>{alone === null ? <div className="big">—</div> : <CountUp value={Math.round(alone)} suffix="%" />}<div className="muted">antes {before === null ? '—' : `${Math.round(before)}%`}</div></div>
        <div className="card gold"><div>Racha</div><CountUp value={days} testId="streak" /><div>{days === 1 ? 'día' : 'días'}</div></div>
        <div className="card red"><div>Próximo CTF</div>{next ? <CountUp value={daysUntil(next.startsOn, today)} /> : <div className="big">—</div>}<div>{next ? 'días' : 'sin datos'}</div></div>
      </div>
      <section className="panel">
        <h2>Mis habilidades</h2>
        <SkillBars values={map} only={shown} />
      </section>
      <section className="panel">
        <h2>Mi actividad</h2>
        <ul className="list">
          {recent.map((r) => <li key={r.id}>{r.name} <span className="muted">· {LABELS.category[r.category]} · {r.done_on === today ? 'hoy' : r.done_on}</span></li>)}
          {!recent.length && <li className="muted">Tu primer reto aparecerá aquí.</li>}
        </ul>
      </section>
      <section className="panel">
        <h2>¿Estoy avanzando?</h2>
        <SignalCards signals={signals} />
      </section>
      <section className="panel">
        <h2>Próximos CTFs</h2>
        {!upcoming.ok && <p className="muted">CTFtime no responde ahora.</p>}
        <ul className="list">{upcoming.ok && upcoming.events.slice(0, 5).map((e) => <li key={e.id}><a href={e.url} target="_blank" rel="noopener noreferrer">{e.name}</a> <span className="muted">· {e.startsOn}</span></li>)}</ul>
      </section>
    </>
  )
}
