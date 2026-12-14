'use server'
import { redirect } from 'next/navigation'
import type { FormState } from '@/components/action-form'
import { createClient } from '@/lib/supabase/server'

const EXPIRED = 'El enlace ya se usó o venció. Pide uno nuevo a tu capitana.'

// El token se canjea solo al pulsar el botón: una vista previa del chat no lo gasta.
export async function acceptLink(_: FormState, data: FormData): Promise<FormState> {
  const type = data.get('type')
  const token_hash = String(data.get('token_hash') ?? '')
  if ((type !== 'invite' && type !== 'recovery') || !token_hash) return { error: EXPIRED }
  const supabase = await createClient()
  const { error } = await supabase.auth.verifyOtp({ type, token_hash })
  if (error) return { error: EXPIRED }
  redirect('/invitacion/clave')
}

export async function setPassword(_: FormState, data: FormData): Promise<FormState> {
  const password = String(data.get('password') ?? '')
  if (password.length < 12) return { error: 'Usa al menos 12 caracteres.' }
  const supabase = await createClient()
  const { error } = await supabase.auth.updateUser({ password })
  if (error) return { error: 'No se pudo guardar la contraseña. Prueba con otra.' }
  redirect('/')
}
