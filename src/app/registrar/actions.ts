'use server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import type { FormState } from '@/components/action-form'
import { recordSchema } from '@/lib/domain/schemas'
import { removeCapture, storeCapture } from '@/lib/evidence-store'
import { requireMember } from '@/lib/session'
import { createClient } from '@/lib/supabase/server'

const FAILED = 'No se pudo guardar. Inténtalo de nuevo.'

function parse(data: FormData) {
  const parsed = recordSchema.safeParse(Object.fromEntries(data))
  if (!parsed.success) return { error: parsed.error.issues[0].message }
  const r = parsed.data
  // Los campos opcionales vacíos se guardan como null (también al editar).
  return { row: { ...r, evidence_url: r.evidence_url ?? null, difficulty: r.difficulty ?? null, help: r.help ?? null, notes: r.notes ?? null, ctf_id: r.ctf_id ?? null } }
}

const message = (code: string) => (code === '23505' ? 'Ya registraste este reto.' : FAILED)

export async function createRecord(_: FormState, data: FormData): Promise<FormState> {
  const me = await requireMember()
  const { row, error } = parse(data)
  if (!row) return { error }
  const supabase = await createClient()
  // La captura se sube antes: si no entra el registro, se borra.
  const capture = await storeCapture(supabase, me.id, data)
  if (capture.error) return { error: capture.error }
  const result = await supabase.from('records').insert({ ...row, capture_path: capture.path ?? null })
  if (result.error) {
    await removeCapture(supabase, capture.path)
    return { error: message(result.error.code) }
  }
  revalidatePath('/', 'layout')
  redirect('/registros')
}

export async function updateRecord(_: FormState, data: FormData): Promise<FormState> {
  const me = await requireMember()
  const id = z.uuid().safeParse(data.get('id'))
  const { row, error } = parse(data)
  if (!id.success || !row) return { error: error ?? FAILED }
  const supabase = await createClient()
  const { data: before } = await supabase.from('records').select('capture_path').eq('id', id.data).eq('author_id', me.id).maybeSingle()
  if (!before) return { error: FAILED }
  const capture = await storeCapture(supabase, me.id, data)
  if (capture.error) return { error: capture.error }
  // Sin archivo nuevo ni "quitar", la captura se queda como está.
  const change = capture.path ? { capture_path: capture.path } : data.get('remove_capture') ? { capture_path: null } : {}
  // RLS solo deja actualizar lo propio: cero filas significa que no era suyo.
  const result = await supabase.from('records').update({ ...row, ...change }).eq('id', id.data).select('id')
  if (result.error || !result.data.length) {
    await removeCapture(supabase, capture.path)
    return { error: result.error ? message(result.error.code) : FAILED }
  }
  if ('capture_path' in change) await removeCapture(supabase, before.capture_path)
  revalidatePath('/', 'layout')
  redirect('/registros')
}
