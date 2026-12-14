'use server'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import type { FormState } from '@/components/action-form'
import { REVIEW } from '@/lib/domain/constants'
import { removeCapture } from '@/lib/evidence-store'
import { requireCaptain, requireMember } from '@/lib/session'
import { createClient } from '@/lib/supabase/server'

export async function deleteRecord(data: FormData) {
  await requireMember()
  const supabase = await createClient()
  const { data: deleted, error } = await supabase.from('records').delete().eq('id', z.uuid().parse(data.get('id'))).select('capture_path')
  if (error) throw new Error('No se pudo borrar')
  await removeCapture(supabase, deleted[0]?.capture_path)
  revalidatePath('/', 'layout')
}

const reviewSchema = z.object({
  id: z.uuid(), status: z.enum(REVIEW), comment: z.string().max(500), version: z.coerce.number().int(),
})

export async function reviewRecord(_: FormState, data: FormData): Promise<FormState> {
  await requireCaptain()
  const parsed = reviewSchema.safeParse(Object.fromEntries(data))
  if (!parsed.success) return { error: 'Revisa los datos.' }
  const supabase = await createClient()
  const { error } = await supabase.rpc('review_record', {
    record_id: parsed.data.id, status: parsed.data.status, comment: parsed.data.comment, seen_version: parsed.data.version,
  })
  revalidatePath('/registros')
  if (error) return { error: error.code === 'P0001' ? 'El registro cambió. Míralo de nuevo antes de revisarlo.' : 'No se pudo guardar.' }
  return { ok: 'Revisión guardada.' }
}
