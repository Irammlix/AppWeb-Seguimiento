import type { RecordRow } from './types'

export function addMonths(date: string, months: number): string {
  const [year, month, day] = date.split('-').map(Number)
  const lastDay = new Date(Date.UTC(year, month - 1 + months + 1, 0)).getUTCDate()
  return new Date(Date.UTC(year, month - 1 + months, Math.min(day, lastDay))).toISOString().slice(0, 10)
}

/** Porcentaje de retos resueltos sola: últimos tres meses y los tres anteriores. */
export function autonomy(records: RecordRow[], memberId: string, today: string): { current: number | null; previous: number | null } {
  const mine = records.filter((r) => r.author_id === memberId && r.kind === 'reto')
  const share = (from: string, to: string) => {
    const retos = mine.filter((r) => r.done_on > from && r.done_on <= to)
    return retos.length ? (retos.filter((r) => r.help === 'sola').length / retos.length) * 100 : null
  }
  const middle = addMonths(today, -3)
  return { current: share(middle, today), previous: share(addMonths(today, -6), middle) }
}

export function monthSummary(records: RecordRow[], memberId: string, today: string): { thisMonth: number; lastMonth: number } {
  const count = (month: string) =>
    records.filter((r) => r.author_id === memberId && r.kind === 'reto' && r.done_on.startsWith(month)).length
  return { thisMonth: count(today.slice(0, 7)), lastMonth: count(addMonths(`${today.slice(0, 7)}-01`, -1).slice(0, 7)) }
}
