import { CATEGORIES, DIFFICULTY } from './constants'
import type { CtfRow, RecordRow } from './types'

export type Signal = { current: number | null; previous: number | null }
export type Signals = Record<'autonomy' | 'level' | 'gaps' | 'ctfSolved' | 'ctfPosition' | 'drill', Signal>

export function addMonths(date: string, months: number): string {
  const [year, month, day] = date.split('-').map(Number)
  const lastDay = new Date(Date.UTC(year, month - 1 + months + 1, 0)).getUTCDate()
  return new Date(Date.UTC(year, month - 1 + months, Math.min(day, lastDay))).toISOString().slice(0, 10)
}

const mean = (values: number[]) => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : null)

function windowSignals(mine: RecordRow[], ctfs: CtfRow[], memberId: string, from: string, to: string) {
  const inWindow = (date: string) => date > from && date <= to
  const retos = mine.filter((r) => inWindow(r.done_on))
  const solo = retos.filter((r) => r.help === 'sola')
  const upToEnd = mine.filter((r) => r.done_on <= to)
  const joined = ctfs.filter((c) => c.participant_ids.includes(memberId) && inWindow(c.ends_on))
  const competitions = joined.filter((c) => c.format !== 'simulacro')
  const drills = joined.filter((c) => c.format === 'simulacro' && c.planned_challenges)
  const competitionIds = new Set(ctfs.filter((c) => c.format !== 'simulacro').map((c) => c.id))
  const solved = retos.filter((r) => r.ctf_id && competitionIds.has(r.ctf_id)).length
  const drillIds = new Set(drills.map((c) => c.id))
  const planned = drills.reduce((total, c) => total + (c.planned_challenges ?? 0), 0)

  return {
    autonomy: retos.length ? (solo.length / retos.length) * 100 : null,
    level: mean(solo.flatMap((r) => (r.difficulty ? [DIFFICULTY[r.difficulty]] : []))),
    gaps: upToEnd.length ? CATEGORIES.filter((c) => !upToEnd.some((r) => r.category === c)).length : null,
    ctfSolved: competitions.length || solved ? solved : null,
    ctfPosition: mean(competitions.flatMap((c) => (c.place && c.total_teams ? [(c.place / c.total_teams) * 100] : []))),
    drill: planned ? (mine.filter((r) => r.ctf_id && drillIds.has(r.ctf_id)).length / planned) * 100 : null,
  }
}

export function progressSignals(records: RecordRow[], ctfs: CtfRow[], memberId: string, today: string): Signals {
  const mine = records.filter((r) => r.author_id === memberId && r.kind === 'reto')
  const middle = addMonths(today, -3)
  const current = windowSignals(mine, ctfs, memberId, middle, today)
  const previous = windowSignals(mine, ctfs, memberId, addMonths(today, -6), middle)
  const keys = Object.keys(current) as (keyof Signals)[]
  return Object.fromEntries(keys.map((k) => [k, { current: current[k], previous: previous[k] }])) as Signals
}

export function monthSummary(records: RecordRow[], memberId: string, today: string): { thisMonth: number; lastMonth: number } {
  const count = (month: string) =>
    records.filter((r) => r.author_id === memberId && r.kind === 'reto' && r.done_on.startsWith(month)).length
  return { thisMonth: count(today.slice(0, 7)), lastMonth: count(addMonths(`${today.slice(0, 7)}-01`, -1).slice(0, 7)) }
}
