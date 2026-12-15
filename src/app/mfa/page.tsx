import { redirect } from 'next/navigation'
import { AuthFrame } from '@/components/auth-frame'
import { getSession } from '@/lib/session'
import { createClient } from '@/lib/supabase/server'
import { MfaForm } from './form'

export default async function MfaPage() {
  const session = await getSession()
  if (!session) redirect('/login')
  if (!session.needsMfa) redirect('/')
  const supabase = await createClient()
  const { data } = await supabase.auth.mfa.listFactors()
  return (
    <AuthFrame line="Una capitana entra con doble llave.">
      <h1>Segundo factor</h1>
      <MfaForm enrolled={Boolean(data?.totp.length)} />
    </AuthFrame>
  )
}
