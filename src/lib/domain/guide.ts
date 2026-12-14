import { LABELS, type Category } from './constants'
import { skillMap } from './skill-map'
import type { RecordRow } from './types'

/** Categorías que la guía propone; las de blue team tienen su propio camino. */
const MAIN: Category[] = ['web', 'crypto', 'forense', 'reversing', 'pwn', 'osint', 'misc']
const DAY = 86_400_000

const shift = (date: string, days: number) => new Date(Date.parse(date) + days * DAY).toISOString().slice(0, 10)

export const daysUntil = (date: string, today: string) => Math.max(0, Math.round((Date.parse(date) - Date.parse(today)) / DAY))

/** Días seguidos con al menos un registro. Sigue viva hasta que termine el día siguiente. */
export function streak(records: RecordRow[], today: string): number {
  const days = new Set(records.map((r) => r.done_on))
  let day = days.has(today) ? today : shift(today, -1)
  let total = 0
  for (; days.has(day); day = shift(day, -1)) total++
  return total
}

export function mission(records: RecordRow[], today: string): string {
  if (!records.length) return 'Registra tu primer reto y empieza tu racha.'
  if (records.some((r) => r.done_on === today)) return 'Misión cumplida por hoy. Vuelve mañana.'
  const map = skillMap(records)
  const weakest = MAIN.toSorted((a, b) => map[a] - map[b])[0]
  return `Resuelve 1 reto de ${LABELS.category[weakest]} y mantén tu racha.`
}
