'use server'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import type { FormState } from '@/components/action-form'
import { CATEGORIES } from '@/lib/domain/constants'
import { requireMember } from '@/lib/session'
import { createClient } from '@/lib/supabase/server'

const specialty = z.preprocess((v) => (v === '' ? null : v), z.enum(CATEGORIES).nullable())
const schema = z.object({ display_name: z.string().trim().min(1).max(40), primary_specialty: specialty, secondary_specialty: specialty })

export async function saveProfile(_: FormState, data: FormData): Promise<FormState> {
  const me = await requireMember()
  const parsed = schema.safeParse(Object.fromEntries(data))
  if (!parsed.success) return { error: 'Revisa los datos.' }
  const supabase = await createClient()
  const { error } = await supabase.from('profiles').update(parsed.data).eq('id', me.id)
  if (error) return { error: 'No se pudo guardar.' }
  revalidatePath('/', 'layout')
  return { ok: 'Perfil guardado.' }
}
