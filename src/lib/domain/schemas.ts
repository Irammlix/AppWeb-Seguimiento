import { z } from 'zod'
import { CATEGORIES, DIFFICULTIES, FORMATS, HELPS, KINDS, PLATFORMS } from './constants'
import { todayLima } from './dates'

const empty = (v: unknown) => (v === '' || v === null ? undefined : v)
const opt = <T extends z.ZodType>(schema: T) => z.preprocess(empty, schema.optional())

export const httpsUrl = z.string().trim().max(2048).refine((value) => {
  if (!/^https:\/\/\S+$/i.test(value)) return false
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.username && !url.password
  } catch {
    return false
  }
}, 'El enlace debe empezar con https:// y no llevar usuario ni contraseña')

const isoDate = z.iso.date('Fecha no válida')

export const recordSchema = z.object({
  kind: z.enum(KINDS),
  platform: z.enum(PLATFORMS),
  name: z.string().trim().min(1, 'Escribe el nombre').max(120),
  category: z.enum(CATEGORIES),
  difficulty: opt(z.enum(DIFFICULTIES)),
  help: opt(z.enum(HELPS)),
  evidence_url: opt(httpsUrl),
  done_on: isoDate.refine((d) => d <= todayLima(), 'La fecha no puede ser futura'),
  notes: opt(z.string().max(2000)),
  ctf_id: opt(z.uuid()),
}).superRefine((r, ctx) => {
  if (r.kind !== 'reto') return
  if (!r.difficulty) ctx.addIssue({ code: 'custom', path: ['difficulty'], message: 'Elige la dificultad' })
  if (!r.help) ctx.addIssue({ code: 'custom', path: ['help'], message: 'Indica cuánta ayuda usaste' })
})

export const ctfSchema = z.object({
  name: z.string().trim().min(1, 'Escribe el nombre').max(120),
  url: opt(httpsUrl),
  starts_on: isoDate,
  ends_on: isoDate,
  format: z.enum(FORMATS),
  place: opt(z.coerce.number().int().min(1)),
  total_teams: opt(z.coerce.number().int().min(1)),
  points: opt(z.coerce.number().min(0)),
  planned_challenges: opt(z.coerce.number().int().min(1).max(100)),
}).superRefine((c, ctx) => {
  const issue = (path: string, message: string) => ctx.addIssue({ code: 'custom', path: [path], message })
  if (c.ends_on < c.starts_on) issue('ends_on', 'El fin no puede ser antes del inicio')
  if (c.place && c.total_teams && c.place > c.total_teams) issue('place', 'El puesto supera el total de equipos')
  if (c.format === 'simulacro' && !c.planned_challenges) issue('planned_challenges', 'Indica cuántos retos se plantearon')
})

export type RecordInput = z.infer<typeof recordSchema>
export type CtfInput = z.infer<typeof ctfSchema>
