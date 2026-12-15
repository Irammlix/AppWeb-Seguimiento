import Link from 'next/link'
import { Photo } from '@/components/activity-feed'
import { Capped } from '@/components/capped'
import { CtfDialog } from '@/components/ctf-dialog'
import { monthGrid, readMonth, shiftMonth } from '@/lib/domain/calendar'
import { LABELS, type Format } from '@/lib/domain/constants'
import { todayLima } from '@/lib/domain/dates'
import { loadMembers } from '@/lib/queries'
import { requireMember } from '@/lib/session'
import { createClient } from '@/lib/supabase/server'

const WEEK = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom']
const show = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('es', { ...options, timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`))
const long = (date: string) => show(date, { day: 'numeric', month: 'long' })

export default async function CtfsPage({ searchParams }: PageProps<'/ctfs'>) {
  await requireMember()
  const supabase = await createClient()
  const [{ data, error }, members] = await Promise.all([
    supabase.from('ctfs').select('id, name, starts_on, ends_on, format, place, total_teams, ctf_participants(member_id), records(id)').order('starts_on', { ascending: false }),
    loadMembers(),
  ])
  if (error) throw new Error('No se pudieron cargar los CTFs')
  const today = todayLima()
  const month = readMonth((await searchParams).mes, today)
  const played = data.filter((c) => c.ends_on < today)
  const coming = data.filter((c) => c.ends_on >= today).sort((a, b) => a.starts_on.localeCompare(b.starts_on))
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
        <div className="muted">Rojo: por jugar. Dorado: jugado.</div>
        <div className="calendar">
          {WEEK.map((d) => <span key={d} className="muted">{d}</span>)}
          {monthGrid(month).map(({ date, inMonth }) => {
            const ours = inMonth ? data.find((c) => c.starts_on <= date && date <= c.ends_on) : undefined
            const state = ours ? (ours.ends_on < today ? 'played' : 'coming') : ''
            // Un CTF de varios días lleva su nombre solo el primer día (o el día 1 si venía del mes anterior).
            const named = ours && (date === ours.starts_on || date.endsWith('-01'))
            return (
              <div key={date} className={`day ${state} ${inMonth ? '' : 'outside'} ${date === today ? 'today-cell' : ''}`}>
                <span>{Number(date.slice(8))}</span>
                {ours && named && <Link href={`/ctfs/${ours.id}`} aria-label={`${ours.name}, ${long(date)}`}>{ours.name}</Link>}
              </div>
            )
          })}
        </div>
      </section>
      <div className="pair">
        <section className="panel">
          <h2>Próximos CTFs</h2>
          <div className="muted">Los que registren aparecen aquí.</div>
          {!coming.length && <p className="muted">Todavía no hay CTFs próximos.</p>}
          <Capped title="Próximos CTFs" items={coming.map((c) => (
            <div key={c.id} className="ctf-card">
              <div>
                <b title={c.name}>{c.name}</b>
                <div className="muted">{long(c.starts_on)}, {LABELS.format[c.format as Format]}</div>
                <div className="faces">{c.ctf_participants.map(({ member_id }) => faces.has(member_id) && <Photo key={member_id} face={faces.get(member_id)!} />)}</div>
              </div>
              <Link className="button secondary" href={`/ctfs/${c.id}`}>Ver</Link>
            </div>
          ))} />
        </section>
        <section className="panel">
          <h2>Nuestros resultados</h2>
          {!played.length && <p className="muted">Todavía no hay CTFs jugados.</p>}
          <Capped title="Nuestros resultados" items={played.map((c) => (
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
