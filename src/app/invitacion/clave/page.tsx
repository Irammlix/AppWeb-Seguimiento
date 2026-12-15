import { cookies } from 'next/headers'
import { ActionForm } from '@/components/action-form'
import { AuthFrame } from '@/components/auth-frame'
import { isValidGrant } from '@/lib/password-grant'
import { getSession } from '@/lib/session'
import { setPassword } from '../actions'

export default async function PasswordPage() {
  const [session, store] = await Promise.all([getSession(), cookies()])
  const allowed = session && isValidGrant(store.get('password_grant')?.value, session.profile.id, process.env.SUPABASE_SECRET_KEY!)
  if (!allowed) return <AuthFrame line="Sin enlace no puedo dejarte pasar."><p>Para cambiar tu contraseña, pide un enlace a tu capitana.</p></AuthFrame>
  return (
    <AuthFrame line="Que sea larga: 12 caracteres como mínimo.">
    <ActionForm action={setPassword}>
      <h1>Elige tu contraseña</h1>
      <label>Nueva contraseña<input name="password" type="password" minLength={12} required autoComplete="new-password" /></label>
      <button>Guardar contraseña</button>
    </ActionForm>
    </AuthFrame>
  )
}
