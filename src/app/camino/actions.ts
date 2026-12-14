'use server'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import type { FormState } from '@/components/action-form'
import { HELPS } from '@/lib/domain/constants'
import { todayLima } from '@/lib/domain/dates'
import { ROUTE_IDS, ROUTES, routeProgress, slug } from '@/lib/domain/routes'
import { httpsUrl } from '@/lib/domain/schemas'
import { removeCapture, storeCapture } from '@/lib/evidence-store'
import { requireMember } from '@/lib/session'
import { createClient } from '@/lib/supabase/server'

const FAILED = 'No se pudo guardar. Inténtalo de nuevo.'
const MARKED = 'Ese módulo ya está marcado.'
const blank = (v: unknown) => (v === '' || v === null ? undefined : v)

export async function chooseRoute(_: FormState, data: FormData): Promise<FormState> {
  const me = await requireMember()
  const route = z.enum(ROUTE_IDS).safeParse(data.get('route'))
  if (!route.success) return { error: FAILED }
  const supabase = await createClient()
  const { error } = await supabase.from('profiles').update({ route: route.data }).eq('id', me.id)
  if (error) return { error: FAILED }
  revalidatePath('/', 'layout')
  return {}
}

const completeSchema = z.object({
  route: z.enum(ROUTE_IDS),
  module: z.string().max(80),
  help: z.preprocess(blank, z.enum(HELPS).optional()),
  evidence_url: z.preprocess(blank, httpsUrl.optional()),
})

export async function completeModule(_: FormState, data: FormData): Promise<FormState> {
  const me = await requireMember()
  const parsed = completeSchema.safeParse(Object.fromEntries(data))
  if (!parsed.success) return { error: parsed.error.issues[0].path[0] === 'evidence_url' ? parsed.error.issues[0].message : FAILED }
  const { route, module, help, evidence_url } = parsed.data
  const supabase = await createClient()
  const { data: rows, error: readError } = await supabase.from('module_progress').select('module').eq('member_id', me.id)
  if (readError) return { error: FAILED }
  const done = new Set(rows.map((r) => r.module))
  if (done.has(module)) return { error: MARKED }
  // Solo se marca el módulo que toca en esa ruta: nadie se salta pasos.
  const { current } = routeProgress(route, done)
  if (current === null || slug(ROUTES[route].modules[current]) !== module) return { error: 'Ese módulo todavía no toca.' }
  const capture = await storeCapture(supabase, me.id, data)
  if (capture.error) return { error: capture.error }
  const { error } = await supabase.from('module_progress')
    .insert({ module, help: help ?? null, evidence_url: evidence_url ?? null, capture_path: capture.path ?? null, done_on: todayLima() })
  if (error) {
    await removeCapture(supabase, capture.path)
    return { error: error.code === '23505' ? MARKED : FAILED }
  }
  revalidatePath('/', 'layout')
  return {}
}

export async function undoModule(data: FormData) {
  const me = await requireMember()
  const supabase = await createClient()
  const { data: deleted, error } = await supabase.from('module_progress').delete()
    .eq('member_id', me.id).eq('module', z.string().max(80).parse(data.get('module'))).select('capture_path')
  if (error) throw new Error('No se pudo quitar la marca')
  await removeCapture(supabase, deleted[0]?.capture_path)
  revalidatePath('/', 'layout')
}
