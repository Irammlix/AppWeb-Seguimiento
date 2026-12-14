import { z } from 'zod'
import { detectImage } from '@/lib/domain/avatar'
import { requireMember } from '@/lib/session'
import { createClient } from '@/lib/supabase/server'

const TABLES = { reto: 'records', modulo: 'module_progress' } as const
const missing = () => new Response(null, { status: 404 })

/** Sirve una captura del bucket privado, solo a integrantes activas. */
export async function GET(_: Request, { params }: { params: Promise<{ tipo: string; id: string }> }) {
  await requireMember()
  const { tipo, id } = await params
  if (!Object.hasOwn(TABLES, tipo) || !z.uuid().safeParse(id).success) return missing()
  const supabase = await createClient()
  const { data: row } = await supabase.from(TABLES[tipo as keyof typeof TABLES]).select('capture_path').eq('id', id).maybeSingle()
  if (!row?.capture_path) return missing()
  const { data } = await supabase.storage.from('evidence').download(row.capture_path)
  if (!data) return missing()
  const type = detectImage(new Uint8Array(await data.slice(0, 16).arrayBuffer()))
  if (!type) return missing()
  return new Response(data, { headers: { 'Content-Type': type, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' } })
}
