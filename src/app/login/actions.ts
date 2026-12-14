'use server'
import { redirect } from 'next/navigation'
import type { FormState } from '@/components/action-form'
import { createClient } from '@/lib/supabase/server'

export async function signIn(_: FormState, data: FormData): Promise<FormState> {
  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({
    email: String(data.get('email') ?? ''),
    password: String(data.get('password') ?? ''),
  })
  if (error) return { error: 'Correo o contraseña incorrectos.' }
  redirect('/')
}

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/login')
}
