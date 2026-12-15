import Link from 'next/link'
import { Photo } from '@/components/activity-feed'
import { CtfDialog } from '@/components/ctf-dialog'
import { getUpcomingEvents } from '@/lib/ctftime'
import { monthGrid, readMonth, shiftMonth } from '@/lib/domain/calendar'
import { LABELS, type Format } from '@/lib/domain/constants'
import { todayLima } from '@/lib/domain/dates'
import { loadMembers } from '@/lib/queries'
import { requireMember } from '@/lib/session'
import { createClient } from '@/lib/supabase/server'
import { addFromCtftime } from './actions'

const WEEK = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom']
const show = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('es', { ...options, timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`))
const long = (date: string) => show(date, { day: 'numeric', month: 'long' })

// Máximo 5 a la vista; el resto queda plegado.
const Capped = ({ items }: { items: React.ReactNode[] }) => (
  <>
    {items.slice(0, 5)}
    {items.length > 5 && <details className="more"><summary className="button secondary">Ver más</summary>{items.slice(5)}</details>}
  </>
)

export default async function CtfsPage({ searchParams }: PageProps<'/ctfs'>) {
  await requireMember()
  const supabase = await createClient()
  const [{ data, error }, upcoming, members] = await Promise.all([
    supabase.from('ctfs').select('id, name, starts_on, ends_on, format, place, total_teams, ctftime_id, ctf_participants(member_id), records(id)').order('starts_on', { ascending: false }),
    getUpcomingEvents(),
    loadMembers(),
  ])
  if (error) throw new Error('No se pudieron cargar los CTFs')
  const today = todayLima()
  const month = readMonth((await searchParams).mes, today)
  const added = new Set(data.map((c) => c.ctftime_id))
  const external = upcoming.ok ? upcoming.events.filter((e) => !added.has(e.id)) : []
  const played = data.filter((c) => c.ends_on < today)
  const faces = new Map(members.map((m) => [m.id, { id: m.id, name: m.username ?? m.display_name, username: m.username, hasAvatar: m.has_avatar }]))

  return (
    <>
      <div className="title">
        <h1>CTFs</h1>
        <CtfDialog label="+ Registrar CTF" />
      </div>
      <section className="panel">
        <div className="title">
          <h2 className="month">{show(`${month}-01`, { month: 'long', year: 'numeric' })}</h2>
          <span className="arrows">
            <Link className="button" href={`/ctfs?mes=${shiftMonth(month, -1)}`} aria-label="Mes anterior" scroll={false}>‹</Link>
            <Link className="button" href={`/ctfs?mes=${shiftMonth(month, 1)}`} aria-label="Mes siguiente" scroll={false}>›</Link>
          </span>
        </div>
        <div className="muted">Rojo: por jugar. Dorado: jugado. Azul: en CTFtime, sin añadir.</div>
        <div className="calendar">
          {WEEK.map((d) => <span key={d} className="muted">{d}</span>)}
          {monthGrid(month).map(({ date, inMonth }) => {
            const ours = inMonth ? data.find((c) => c.starts_on <= date && date <= c.ends_on) : undefined
            const other = inMonth && !ours ? external.find((e) => e.startsOn === date) : undefined
            const state = ours ? (ours.ends_on < today ? 'played' : 'coming') : other ? 'external' : ''
            return (
              <div key={date} className={`day ${state} ${inMonth ? '' : 'outside'} ${date === today ? 'today-cell' : ''}`}>
                <span>{Number(date.slice(8))}</span>
                {ours && <Link href={`/ctfs/${ours.id}`} aria-label={`${ours.name}, ${long(date)}`}>{ours.name}</Link>}
                {other && (
                  <form action={addFromCtftime}>
                    <input type="hidden" name="event" value={other.id} />
                    <button aria-label={`Añadir ${other.name}`} title={`Añadir ${other.name}`}>{other.name}</button>
                  </form>
                )}
              </div>
            )
          })}
        </div>
      </section>
      <div className="pair">
        <section className="panel">
          <h2>Próximos en CTFtime</h2>
          <div className="muted">Se traen solos. Añade los que van a jugar.</div>
          {!upcoming.ok && <p className="muted">CTFtime no responde ahora. Puedes registrar el CTF a mano.</p>}
          <Capped items={external.map((e) => (
            <div key={e.id} className="ctf-card">
              <div>
                <b>{e.name}</b>
                <div className="muted">{long(e.startsOn)}, {LABELS.format[e.format]}</div>
              </div>
              <form action={addFromCtftime}>
                <input type="hidden" name="event" value={e.id} />
                <button className="secondary">Añadir</button>
              </form>
            </div>
          ))} />
        </section>
        <section className="panel">
          <h2>Nuestros resultados</h2>
          {!played.length && <p className="muted">Todavía no hay CTFs jugados.</p>}
          <Capped items={played.map((c) => (
            <div key={c.id} className="ctf-card played">
              <div>
                <b>{c.name}</b>
                <div className="muted">{long(c.starts_on)}, {LABELS.format[c.format as Format]}</div>
                <div className="faces">{c.ctf_participants.map(({ member_id }) => faces.has(member_id) && <Photo key={member_id} face={faces.get(member_id)!} />)}</div>
              </div>
              <div className="row">
                {c.place && <div className="place"><b>{c.place}.º</b><span className="muted">{c.total_teams && `de ${c.total_teams}, `}{c.records.length} {c.records.length === 1 ? 'reto' : 'retos'}</span></div>}
                <Link className="button secondary" href={`/ctfs/${c.id}`}>Ver retos</Link>
              </div>
            </div>
          ))} />
        </section>
      </div>
    </>
  )
}
