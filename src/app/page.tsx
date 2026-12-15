import Link from 'next/link'
import { ActivityFeed } from '@/components/activity-feed'
import { CountUp } from '@/components/count-up'
import { Guide } from '@/components/guide'
import { SkillBars } from '@/components/skill-bars'
import { createClient } from '@/lib/supabase/server'
import { activity } from '@/lib/domain/activity'
import { LABELS } from '@/lib/domain/constants'
import { todayLima } from '@/lib/domain/dates'
import { daysUntil, greetings, mission, streak, weakestCategory } from '@/lib/domain/guide'
import { weekStart } from '@/lib/domain/points'
import { MODULE_NAMES, ROUTES, routeProgress, slug } from '@/lib/domain/routes'
import { autonomy, monthSummary } from '@/lib/domain/progress'
import { skillMap } from '@/lib/domain/skill-map'
import { loadTeamData } from '@/lib/queries'
import { requireMember } from '@/lib/session'

export default async function HomePage() {
  const me = await requireMember()
  const today = todayLima()
  const supabase = await createClient()
  const [{ records, modules }, { data: nextCtf }] = await Promise.all([
    loadTeamData(),
    supabase.from('ctfs').select('starts_on').gte('ends_on', today).order('starts_on').limit(1),
  ])
  // La pantalla de inicio compara a cada una consigo misma: aquí no salen las demás.
  const mine = records.filter((r) => r.author_id === me.id)
  const month = monthSummary(mine, me.id, today)
  const myModules = modules.filter((m) => m.member_id === me.id)
  const recent = activity(mine, myModules).slice(0, 5)
  const dates = [...mine, ...myModules].map((r) => r.done_on)
  const days = streak(dates, today)
  const doneToday = dates.includes(today)
  const next = nextCtf?.[0] ? { startsOn: nextCtf[0].starts_on } : undefined
  const { current: alone, previous: before } = autonomy(mine, me.id, today)
  const map = skillMap(mine)
  const task = mission(mine, today)
  const lines = greetings(mine, dates, today, next ? daysUntil(next.startsOn, today) : null)
  const weakest = weakestCategory(mine)
  const weakestThisWeek = mine.filter((r) => r.kind === 'reto' && r.category === weakest && r.done_on >= weekStart(today)).length
  const route = me.route ?? 'cjca'
  const { current } = routeProgress(route, new Set(myModules.map((m) => m.module)))
  const currentModule = current === null ? null : MODULE_NAMES[slug(ROUTES[route].modules[current])]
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
            <div className="muted">{me.real_name ?? 'Completa tu perfil'}{me.primary_specialty && `, ${LABELS.category[me.primary_specialty].toLowerCase()}`}</div>
          </div>
        </div>
        <div className="mission">
          <small>Misión de hoy</small>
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
        <SkillBars values={map} />
      </section>
      <section className="panel">
        <h2>Mi actividad</h2>
        {recent.length ? <ActivityFeed events={recent} today={today} /> : <p className="muted">Tu primer reto aparecerá aquí.</p>}
      </section>
      <section className="panel">
        <h2>Practicar</h2>
        <Link className="practice" href="/registrar">2 retos de {LABELS.category[weakest]}<span className="muted">Tu categoría más floja, {Math.min(weakestThisWeek, 2)} de 2 esta semana.</span></Link>
        {currentModule && <Link className="practice" href="/camino">{currentModule}<span className="muted">El módulo en curso de tu ruta.</span></Link>}
      </section>
    </>
  )
}
