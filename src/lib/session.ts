import 'server-only'
import { notFound, redirect } from 'next/navigation'
import { cache } from 'react'
import type { Category } from './domain/constants'
import type { RouteId } from './domain/routes'
import { createClient } from './supabase/server'

export type Profile = {
  id: string; display_name: string; role: 'integrante' | 'capitana'; active: boolean
  primary_specialty: Category | null; secondary_specialty: Category | null
  username: string | null; real_name: string | null; has_avatar: boolean; route: RouteId | null
}

export const getSession = cache(async () => {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  const [{ data: profile }, { data: aal }] = await Promise.all([
    supabase.from('profiles').select('id, display_name, role, active, primary_specialty, secondary_specialty, username, real_name, has_avatar, route').eq('id', user.id).single<Profile>(),
    supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
  ])
  if (!profile) return null
  return { profile, needsMfa: profile.role === 'capitana' && aal?.currentLevel !== 'aal2' }
})

export async function requireMember(): Promise<Profile> {
  const session = await getSession()
  if (!session) redirect('/login')
  if (!session.profile.active) redirect('/cuenta-desactivada')
  if (session.needsMfa) redirect('/mfa')
  return session.profile
}

export async function requireCaptain(): Promise<Profile> {
  const profile = await requireMember()
  if (profile.role !== 'capitana') notFound()
  return profile
}
