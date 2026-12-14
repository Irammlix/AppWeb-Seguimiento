import { score } from './skill-map'
import type { RecordRow } from './types'

// Puntos, clasificación y mapas se calculan aquí a partir de los registros: no se guardan.

const DAY = 86_400_000
const TEAM_GOAL = 20

const shift = (date: string, days: number) => new Date(Date.parse(date) + days * DAY).toISOString().slice(0, 10)
/** 0 es lunes, 6 es domingo. */
const weekday = (date: string) => (new Date(date).getUTCDay() + 6) % 7
const thisWeek = (records: RecordRow[], today: string) => {
  const from = weekStart(today)
  return records.filter((r) => r.done_on >= from && r.done_on <= today)
}

/** El lunes de la semana de `today` (fechas ya en hora de Lima). */
export const weekStart = (today: string) => shift(today, -weekday(today))

export function weekPoints(records: RecordRow[], memberId: string, today: string): number {
  const total = thisWeek(records, today).filter((r) => r.author_id === memberId).reduce((sum, r) => sum + score(r), 0)
  return Math.round(total * 10) / 10
}

/** De más a menos puntos; quienes empatan comparten puesto. */
export function ranking(memberIds: string[], records: RecordRow[], today: string): { memberId: string; points: number; place: number }[] {
  const rows = memberIds.map((memberId) => ({ memberId, points: weekPoints(records, memberId, today) }))
    .sort((a, b) => b.points - a.points)
  return rows.map((row) => ({ ...row, place: rows.findIndex((r) => r.points === row.points) + 1 }))
}

export function teamGoal(records: RecordRow[], today: string): { done: number; goal: typeof TEAM_GOAL; daysLeft: number } {
  return { done: thisWeek(records, today).filter((r) => r.kind === 'reto').length, goal: TEAM_GOAL, daysLeft: 7 - weekday(today) }
}

/** Actividad por día: `weeks` columnas de lunes a domingo, la última es la semana actual. */
export function contributions(dates: string[], today: string, weeks: number): number[][] {
  const counts = new Map<string, number>()
  for (const date of dates) counts.set(date, (counts.get(date) ?? 0) + 1)
  const first = shift(weekStart(today), -7 * (weeks - 1))
  return Array.from({ length: weeks }, (_, w) => Array.from({ length: 7 }, (_, d) => counts.get(shift(first, w * 7 + d)) ?? 0))
}
