import 'server-only'
import { createClient } from '@supabase/supabase-js'

/** Clave privilegiada: salta RLS. Usar solo después de requireCaptain(). */
export function createAdminClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}
