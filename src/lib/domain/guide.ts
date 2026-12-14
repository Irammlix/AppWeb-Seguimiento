import { CATEGORIES, LABELS } from './constants'
import { skillMap } from './skill-map'
import type { RecordRow } from './types'

const DAY = 86_400_000

const shift = (date: string, days: number) => new Date(Date.parse(date) + days * DAY).toISOString().slice(0, 10)

export const daysUntil = (date: string, today: string) => Math.max(0, Math.round((Date.parse(date) - Date.parse(today)) / DAY))

/** Días seguidos con actividad (retos, avances o módulos). Sigue viva hasta que termine el día siguiente. */
export function streak(dates: string[], today: string): number {
  const days = new Set(dates)
  let day = days.has(today) ? today : shift(today, -1)
  let total = 0
  for (; days.has(day); day = shift(day, -1)) total++
  return total
}

export type Line = { text: string; audio: 0 | 1 | 2 | 3 | 4 }

/** Lo que dice Hachimi. El texto puede llevar números; los cinco audios no. */
export function greetings(mine: RecordRow[], dates: string[], today: string, ctfDays: number | null): Line[] {
  const lines: Line[] = []
  if (!dates.includes(today)) lines.push({ audio: 0, text: 'Así que tú eres la nueva promesa. Demuéstramelo.' })
  const map = skillMap(mine)
  if (mine.length) {
    const weakest = weakestCategory(mine)
    const solved = mine.filter((r) => r.kind === 'reto' && r.category === weakest).length
    lines.push({ audio: 1, text: solved
      ? `¿Solo ${solved} ${solved === 1 ? 'reto' : 'retos'} de ${LABELS.category[weakest]}? Yo sé que puedes más.`
      : `Todavía nada de ${LABELS.category[weakest]}. Ve por ella.` })
  }
  const days = streak(dates, today)
  if (days > 1) lines.push({ audio: 2, text: `${days} días seguidos. No me falles hoy.` })
  if (ctfDays !== null) {
    const when = ctfDays === 0 ? 'Hoy' : ctfDays === 1 ? 'Mañana' : `En ${ctfDays} días`
    lines.push({ audio: 3, text: `${when} hay CTF. Llega con hambre.` })
  }
  if (CATEGORIES.every((c) => c === 'forense' || map.forense > map[c])) lines.push({ audio: 4, text: 'Forense ya es tu terreno. ¿Te atreves con reversing?' })
  return lines
}

export const weakestCategory = (records: RecordRow[]) => {
  const map = skillMap(records)
  return CATEGORIES.toSorted((a, b) => map[a] - map[b])[0]
}

/** "hoy", "ayer" o "hace N días". */
export function ago(date: string, today: string): string {
  const days = daysUntil(today, date)
  return days === 0 ? 'hoy' : days === 1 ? 'ayer' : `hace ${days} días`
}

export function mission(records: RecordRow[], today: string): string {
  if (!records.length) return 'Registra tu primer reto y empieza tu racha.'
  if (records.some((r) => r.done_on === today)) return 'Misión cumplida por hoy. Vuelve mañana.'
  return `Resuelve 1 reto de ${LABELS.category[weakestCategory(records)]} y mantén tu racha.`
}
