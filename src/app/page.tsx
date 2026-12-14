import Link from 'next/link'
import { Guide } from '@/components/guide'
import { SignalCards } from '@/components/signals'
import { SkillBars } from '@/components/skill-bars'
import { getUpcomingEvents } from '@/lib/ctftime'
import { LABELS } from '@/lib/domain/constants'
import { todayLima } from '@/lib/domain/dates'
import { daysUntil, mission, streak } from '@/lib/domain/guide'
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
  const signals = progressSignals(mine, ctfs, me.id, today)
  const recent = mine.toSorted((a, b) => b.done_on.localeCompare(a.done_on)).slice(0, 5)
  const days = streak(mine, today)
  const doneToday = mine.some((r) => r.done_on === today)
  const next = upcoming.ok ? upcoming.events[0] : undefined
  const alone = signals.autonomy.current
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
            : <Link href="/perfil" className="avatar muted">+</Link>}
          <div>
            <h1>{me.username ?? me.display_name}</h1>
            <div className="muted">{me.real_name ?? 'Completa tu perfil'}{me.primary_specialty && ` · ${LABELS.category[me.primary_specialty]}`}</div>
          </div>
        </div>
        <div className="mission">
          <small>MISIÓN DE HOY</small>
          <div>{task}</div>
          <Link className="button" href="/registrar">{mine.length ? 'Registrar lo que resolví' : 'Registrar mi primer reto'}</Link>
        </div>
        <Guide lines={lines} celebrate={doneToday} />
      </section>
      <div className="cards" style={{ marginTop: '.75rem' }}>
        <div className="card"><div>Retos este mes</div><div className="big" data-testid="this-month">{month.thisMonth}</div><div className="muted">Mes anterior: {month.lastMonth}</div></div>
        <div className="card"><div>Sin ayuda</div><div className="big">{alone === null ? '—' : `${Math.round(alone)} %`}</div><div className="muted">Últimos 3 meses</div></div>
        <div className="card gold"><div>Racha</div><div className="big" data-testid="streak">{days}</div><div>{days === 1 ? 'día' : 'días'}</div></div>
        <div className="card red"><div>Próximo CTF</div><div className="big">{next ? daysUntil(next.startsOn, today) : '—'}</div><div>{next ? 'días' : 'sin datos'}</div></div>
      </div>
      <h2>Mis categorías</h2>
      <SkillBars values={skillMap(mine)} />
      <h2>¿Estoy avanzando?</h2>
      <SignalCards signals={signals} />
      <h2>Recientes</h2>
      <ul className="panel">{recent.map((r) => <li key={r.id}>{r.name} <span className="muted">· {LABELS.category[r.category]} · {r.done_on}</span></li>)}{!recent.length && <li className="muted">Todavía no hay registros.</li>}</ul>
      <h2>Próximos CTFs</h2>
      {!upcoming.ok && <p className="muted">CTFtime no responde ahora.</p>}
      <ul>{upcoming.ok && upcoming.events.slice(0, 5).map((e) => <li key={e.id}><a href={e.url} target="_blank" rel="noopener noreferrer">{e.name}</a> <span className="muted">· {e.startsOn}</span></li>)}</ul>
    </>
  )
}
