import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Photo } from '@/components/activity-feed'
import { Contributions } from '@/components/contributions'
import { SkillBars } from '@/components/skill-bars'
import { LABELS, type Category } from '@/lib/domain/constants'
import { todayLima } from '@/lib/domain/dates'
import { ago, streak } from '@/lib/domain/guide'
import { ranking } from '@/lib/domain/points'
import { ROUTES, routeProgress, slug, type RouteId } from '@/lib/domain/routes'
import { skillMap } from '@/lib/domain/skill-map'
import { loadMembers, loadTeamData } from '@/lib/queries'
import { requireMember } from '@/lib/session'
import { createClient } from '@/lib/supabase/server'
import { EditForm, PROFILE_LINKS, type Links } from '../../perfil/edit-form'
import { EditableCard, RouteSteps, type Step } from './parts'

type Person = Links & {
  id: string; username: string; display_name: string; real_name: string | null; has_avatar: boolean
  primary_specialty: Category | null; route: RouteId | null
}

export default async function MemberPage({ params, searchParams }: PageProps<'/escuadron/[username]'>) {
  const me = await requireMember()
  const [{ username }, { guardado }] = await Promise.all([params, searchParams])
  if (!/^[a-z0-9_]{3,24}$/.test(username)) notFound()
  const supabase = await createClient()
  const { data: person, error } = await supabase.from('profiles')
    .select('id, username, display_name, real_name, has_avatar, primary_specialty, route, htb_url, thm_url, github_url, linkedin_url')
    .eq('username', username).eq('active', true).maybeSingle<Person>()
  if (error) throw new Error('No se pudo cargar el perfil')
  if (!person) notFound()

  const [members, team] = await Promise.all([loadMembers(), loadTeamData()])
  const today = todayLima()
  const mine = person.id === me.id
  const records = team.records.filter((r) => r.author_id === person.id)
  const retos = records.filter((r) => r.kind === 'reto').sort((a, b) => b.done_on.localeCompare(a.done_on))
  const modules = team.modules.filter((m) => m.member_id === person.id)
  const dates = [...records, ...modules].map((r) => r.done_on)
  const active = new Set(members.map((m) => m.id))
  const { place, points } = ranking([...active], team.records, today).find((r) => r.memberId === person.id)!
  const ctfs = team.ctfs.filter((c) => c.participant_ids.includes(person.id) && c.starts_on <= today).length
  const days = streak(dates, today)

  const route = ROUTES[person.route ?? 'cjca']
  const progress = routeProgress(person.route ?? 'cjca', new Set(modules.map((m) => m.module)))
  const all: Step[] = route.modules.map((name, i) => {
    const record = modules.find((m) => m.module === slug(name))
    return { name, icon: `/modulos/${slug(name)}.svg`, state: record ? 'done' : i === progress.current ? 'now' : 'todo', evidence: record?.evidence_url ?? null }
  })
  // En curso primero, luego lo que sigue y al final lo completado, lo más reciente arriba.
  const steps = [...all.filter((s) => s.state === 'now'), ...all.filter((s) => s.state === 'todo'), ...all.filter((s) => s.state === 'done').reverse()]

  const card = (
    <>
      <Photo face={{ id: person.id, name: person.username, username: person.username, hasAvatar: person.has_avatar }} className="avatar empty" />
      <div className="details">
        <h1>{person.username}</h1>
        <div className="muted">{person.real_name ?? person.display_name}</div>
        {person.primary_specialty && <div>Especialidad: {LABELS.category[person.primary_specialty]}</div>}
        <div className="links">
          {PROFILE_LINKS.map(([key, label]) => person[key] && <a key={key} href={person[key]} target="_blank" rel="noopener noreferrer">{label}</a>)}
        </div>
      </div>
      <div className="place">
        <b>{place}.º</b><span>de {members.length} esta semana</span><span className="muted">{points} puntos</span>
      </div>
    </>
  )

  const items = retos.map((r) => (
    <div className="solved" key={r.id}>
      {r.name}
      <div className="muted">
        {LABELS.category[r.category]}, {LABELS.platform[r.platform]}{r.difficulty && `, ${LABELS.difficulty[r.difficulty].toLowerCase()}`}{r.help && `, ${LABELS.help[r.help].toLowerCase()}`}. {ago(r.done_on, today)}. {!r.evidence_url && !r.capture_path && <span className="no-evidence">Sin evidencia</span>}
      </div>
    </div>
  ))

  return (
    <>
      <Link className="muted" href="/escuadron">Volver a Escuadrón</Link>
      {mine
        ? <EditableCard key={person.username} card={card} startOpen={guardado === '1'} form={<EditForm me={me} links={person} />} />
        : <section className="panel face-card">{card}</section>}
      <div className="stats">
        <div className="panel"><span className="muted">Retos en total</span><b>{retos.length}</b></div>
        <div className="panel"><span className="muted">Racha actual</span><b className="first">{days}</b></div>
        <div className="panel"><span className="muted">CTFs jugados</span><b>{ctfs}</b></div>
        <div className="panel"><span className="muted">Puntos de la semana</span><b className="pink">{points}</b></div>
      </div>
      <div className="pair">
        <section className="panel">
          <h2>Habilidades</h2>
          <SkillBars values={skillMap(records)} />
        </section>
        <RouteSteps title={`Ruta de Hack The Box: ${route.name}`} summary={`${progress.done} de ${progress.total} módulos`} steps={steps} />
      </div>
      <section className="panel">
        <h2>Mapa de contribuciones</h2>
        <Contributions today={today} people={[{ id: person.id, name: person.username, dates }]} />
      </section>
      <section className="panel">
        <h2>{mine ? 'Mis retos' : 'Sus retos'}</h2>
        {items.length === 0 && <p className="muted">Todavía no hay retos.</p>}
        {items.slice(0, 5)}
        {items.length > 5 && <details className="more"><summary className="button secondary">Ver más</summary>{items.slice(5)}</details>}
        {mine && <p><Link href={`/registros?integrante=${me.id}`}>Editar mis registros</Link></p>}
      </section>
    </>
  )
}
