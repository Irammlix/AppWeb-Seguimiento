import { cookies } from 'next/headers'
import { ActionForm } from '@/components/action-form'
import { isValidGrant } from '@/lib/password-grant'
import { getSession } from '@/lib/session'
import { setPassword } from '../actions'

export default async function PasswordPage() {
  const [session, store] = await Promise.all([getSession(), cookies()])
  const allowed = session && isValidGrant(store.get('password_grant')?.value, session.profile.id, process.env.SUPABASE_SECRET_KEY!)
  if (!allowed) return <p>Para cambiar tu contraseña, pide un enlace a tu capitana.</p>
  return (
    <ActionForm action={setPassword} className="panel narrow center">
      <h1>Elige tu contraseña</h1>
      <label>Nueva contraseña<input name="password" type="password" minLength={12} required autoComplete="new-password" /></label>
      <button>Guardar contraseña</button>
    </ActionForm>
  )
}
