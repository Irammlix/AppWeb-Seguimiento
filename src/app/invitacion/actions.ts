'use server'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import type { FormState } from '@/components/action-form'
import { createGrant, isValidGrant } from '@/lib/password-grant'
import { createClient } from '@/lib/supabase/server'

const EXPIRED = 'El enlace ya se usó o venció. Pide uno nuevo a tu capitana.'

const GRANT = 'password_grant'

async function canSetPassword() {
  const supabase = await createClient()
  const [{ data: { user } }, store] = await Promise.all([supabase.auth.getUser(), cookies()])
  return Boolean(user && isValidGrant(store.get(GRANT)?.value, user.id, process.env.SUPABASE_SECRET_KEY!))
}

// El token se canjea solo al pulsar el botón: una vista previa del chat no lo gasta.
export async function acceptLink(_: FormState, data: FormData): Promise<FormState> {
  const type = data.get('type')
  const token_hash = String(data.get('token_hash') ?? '')
  if ((type !== 'invite' && type !== 'recovery') || !token_hash) return { error: EXPIRED }
  const supabase = await createClient()
  const { data: verified, error } = await supabase.auth.verifyOtp({ type, token_hash })
  if (error || !verified.user) return { error: EXPIRED }
  const store = await cookies()
  store.set(GRANT, createGrant(verified.user.id, process.env.SUPABASE_SECRET_KEY!), {
    httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production', path: '/invitacion', maxAge: 15 * 60,
  })
  redirect('/invitacion/clave')
}

export async function setPassword(_: FormState, data: FormData): Promise<FormState> {
  const password = String(data.get('password') ?? '')
  if (password.length < 12) return { error: 'Usa al menos 12 caracteres.' }
  const supabase = await createClient()
  if (!(await canSetPassword())) return { error: 'Para cambiar tu contraseña, pide un enlace a tu capitana.' }
  const { error } = await supabase.auth.updateUser({ password })
  if (error) return { error: 'No se pudo guardar la contraseña. Prueba con otra.' }
  const store = await cookies()
  store.delete({ name: GRANT, path: '/invitacion' })
  redirect('/')
}
