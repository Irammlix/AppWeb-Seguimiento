'use server'
import { redirect } from 'next/navigation'
import { getSession } from '@/lib/session'
import { createClient } from '@/lib/supabase/server'

export type MfaState = { error?: string; factorId?: string; qr?: string; secret?: string }

export async function mfaStep(state: MfaState, data: FormData): Promise<MfaState> {
  if (!(await getSession())) redirect('/login')
  const supabase = await createClient()
  const { data: factors } = await supabase.auth.mfa.listFactors()
  const code = String(data.get('code') ?? '').trim()

  if (!code) {
    // Alta: se descartan intentos anteriores sin verificar.
    for (const f of factors?.all.filter((f) => f.status === 'unverified') ?? []) {
      await supabase.auth.mfa.unenroll({ factorId: f.id })
    }
    const { data: factor, error } = await supabase.auth.mfa.enroll({ factorType: 'totp' })
    if (error) return { error: 'No se pudo activar el segundo factor.' }
    return { factorId: factor.id, qr: factor.totp.qr_code, secret: factor.totp.secret }
  }

  const factorId = factors?.totp[0]?.id ?? state.factorId
  if (!factorId) return { error: 'Activa primero el segundo factor.' }
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code })
  if (error) return { ...state, error: 'Código incorrecto.' }
  redirect('/')
}
