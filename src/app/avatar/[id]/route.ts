import { z } from 'zod'
import { detectImage } from '@/lib/domain/avatar'
import { requireMember } from '@/lib/session'
import { createClient } from '@/lib/supabase/server'

/** Sirve la foto desde el bucket privado, solo a integrantes activas. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  await requireMember()
  const id = z.uuid().safeParse((await params).id)
  if (!id.success) return new Response(null, { status: 404 })
  const supabase = await createClient()
  const { data } = await supabase.storage.from('avatars').download(`${id.data}/foto`)
  if (!data) return new Response(null, { status: 404 })
  const type = detectImage(new Uint8Array(await data.slice(0, 16).arrayBuffer()))
  if (!type) return new Response(null, { status: 404 })
  return new Response(data, { headers: { 'Content-Type': type, 'Cache-Control': 'private, no-cache' } })
}
