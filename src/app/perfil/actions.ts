'use server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import type { FormState } from '@/components/action-form'
import { AVATAR_MAX_BYTES, detectImage } from '@/lib/domain/avatar'
import { CATEGORIES } from '@/lib/domain/constants'
import { httpsUrl } from '@/lib/domain/schemas'
import { requireMember } from '@/lib/session'
import { createClient } from '@/lib/supabase/server'

const specialty = z.preprocess((v) => (v === '' ? null : v), z.enum(CATEGORIES).nullable())
const blank = (v: unknown) => (typeof v === 'string' && !v.trim() ? null : v)
const link = z.preprocess(blank, httpsUrl.nullable()).optional()
const schema = z.object({
  display_name: z.string().trim().min(1).max(40),
  username: z.preprocess(blank, z.string().trim().regex(/^[a-z0-9_]{3,24}$/).nullable()),
  real_name: z.preprocess(blank, z.string().trim().max(80).nullable()),
  primary_specialty: specialty,
  secondary_specialty: specialty,
  htb_url: link,
  thm_url: link,
  github_url: link,
  linkedin_url: link,
})

export async function saveProfile(_: FormState, data: FormData): Promise<FormState> {
  const me = await requireMember()
  const parsed = schema.safeParse(Object.fromEntries(data))
  if (!parsed.success) {
    const badLink = parsed.error.issues.some((i) => String(i.path[0]).endsWith('_url'))
    return { error: badLink ? 'Los enlaces deben empezar con https://' : 'Revisa los datos.' }
  }
  const supabase = await createClient()
  const file = data.get('avatar')
  let avatar: { has_avatar: true } | undefined
  if (file instanceof File && file.size > 0) {
    const invalid = { error: 'La foto debe ser PNG, JPG o WebP de hasta 2 MB.' }
    if (file.size > AVATAR_MAX_BYTES) return invalid
    const bytes = new Uint8Array(await file.arrayBuffer())
    const contentType = detectImage(bytes)
    if (!contentType) return invalid
    const { error } = await supabase.storage.from('avatars').upload(`${me.id}/foto`, bytes, { contentType, upsert: true })
    if (error) return { error: 'No se pudo subir la foto.' }
    avatar = { has_avatar: true }
  }
  const { error } = await supabase.from('profiles').update({ ...parsed.data, ...avatar }).eq('id', me.id)
  if (error) return { error: error.code === '23505' ? 'Ese username ya está en uso.' : 'No se pudo guardar.' }
  revalidatePath('/', 'layout')
  // La página del perfil depende del username: si cambió, se va a la nueva.
  const { username } = parsed.data
  if (username !== me.username) redirect(username ? `/escuadron/${username}?guardado=1` : '/perfil')
  return { ok: 'Perfil guardado.' }
}
