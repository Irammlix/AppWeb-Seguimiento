'use server'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { requireCaptain } from '@/lib/session'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'

export type LinkState = { error?: string; link?: string }

const inviteSchema = z.object({ email: z.email(), display_name: z.string().trim().min(1).max(40) })

const buildLink = (type: 'invite' | 'recovery', tokenHash: string) =>
  `${process.env.APP_URL}/invitacion?${new URLSearchParams({ token_hash: tokenHash, type })}`

export async function inviteMember(_: LinkState, data: FormData): Promise<LinkState> {
  const captain = await requireCaptain()
  const parsed = inviteSchema.safeParse(Object.fromEntries(data))
  if (!parsed.success) return { error: 'Revisa el correo y el nombre.' }
  const admin = createAdminClient()
  const { data: created, error } = await admin.auth.admin.generateLink({
    type: 'invite',
    email: parsed.data.email,
    options: { data: { display_name: parsed.data.display_name } },
  })
  if (error) return { error: 'No se pudo invitar. ¿Ese correo ya tiene cuenta?' }
  await admin.from('profiles').update({ invited_by: captain.id }).eq('id', created.user.id)
  revalidatePath('/admin')
  return { link: buildLink('invite', created.properties.hashed_token) }
}

export async function resetLink(_: LinkState, data: FormData): Promise<LinkState> {
  await requireCaptain()
  const id = z.uuid().safeParse(data.get('member'))
  if (!id.success) return { error: 'Integrante no válida.' }
  const admin = createAdminClient()
  const { data: found } = await admin.auth.admin.getUserById(id.data)
  if (!found.user?.email) return { error: 'No se encontró la cuenta.' }
  const { data: created, error } = await admin.auth.admin.generateLink({ type: 'recovery', email: found.user.email })
  if (error) return { error: 'No se pudo generar el enlace.' }
  return { link: buildLink('recovery', created.properties.hashed_token) }
}

export async function setActive(data: FormData) {
  await requireCaptain()
  const supabase = await createClient()
  const { error } = await supabase.rpc('set_member_active', {
    member: z.uuid().parse(data.get('member')),
    is_active: data.get('active') === 'true',
  })
  if (error) throw new Error('No se pudo cambiar el estado')
  revalidatePath('/admin')
}
