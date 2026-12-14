import { z } from 'zod'
import type { Format } from './domain/constants'
import { todayLima } from './domain/dates'

// Única salida de red hacia terceros. El host es fijo: nunca se visitan enlaces escritos por usuarias.
const API = 'https://ctftime.org/api/v1/events/'

export type CtftimeEvent = { id: number; name: string; url: string; startsOn: string; endsOn: string; format: Format }

const eventSchema = z.object({
  id: z.number().int().positive(), title: z.string(), url: z.string().default(''), ctftime_url: z.string().default(''),
  start: z.iso.datetime({ offset: true }), finish: z.iso.datetime({ offset: true }), format: z.string().default(''),
})

const FORMAT: Record<string, Format> = { Jeopardy: 'jeopardy', 'Attack-Defense': 'attack_defense' }

function toEvent(e: z.infer<typeof eventSchema>): CtftimeEvent {
  const url = [e.url, e.ctftime_url].find((u) => /^https:\/\/[^\s@/]+([/?#]\S*)?$/.test(u)) ?? `https://ctftime.org/event/${e.id}/`
  return {
    id: e.id, name: e.title.trim().slice(0, 120) || `Evento ${e.id}`, url,
    startsOn: todayLima(new Date(e.start)), endsOn: todayLima(new Date(e.finish)), format: FORMAT[e.format] ?? 'otro',
  }
}

async function get<T>(url: string, schema: z.ZodType<T>): Promise<T | null> {
  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(5000), headers: { 'User-Agent': 'centro-entrenamiento-ctf' }, next: { revalidate: 3600 },
    } as RequestInit)
    if (!response.ok) return null
    return schema.parse(await response.json())
  } catch {
    return null
  }
}

export async function getUpcomingEvents(): Promise<{ ok: true; events: CtftimeEvent[] } | { ok: false }> {
  const start = Math.floor(Date.now() / 3_600_000) * 3600 // redondeado a la hora para que la caché sirva
  const events = await get(`${API}?limit=20&start=${start}&finish=${start + 90 * 86400}`, z.array(eventSchema))
  return events ? { ok: true, events: events.map(toEvent) } : { ok: false }
}

export async function getEvent(id: number): Promise<CtftimeEvent | null> {
  const event = await get(`${API}${id}/`, eventSchema)
  return event ? toEvent(event) : null
}
