import 'server-only'
import { checkCapture } from './domain/evidence'
import type { createClient } from './supabase/server'

type Client = Awaited<ReturnType<typeof createClient>>

const EXTENSION = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' }

/** Sube la captura del formulario, si vino, a la carpeta de su autora. Sin archivo no devuelve ni ruta ni error. */
export async function storeCapture(supabase: Client, memberId: string, data: FormData): Promise<{ path?: string; error?: string }> {
  const file = data.get('capture')
  if (!(file instanceof File) || !file.size) return {}
  const checked = await checkCapture(file)
  if ('error' in checked) return { error: checked.error }
  const path = `${memberId}/${crypto.randomUUID()}.${EXTENSION[checked.type]}`
  const { error } = await supabase.storage.from('evidence').upload(path, checked.bytes, { contentType: checked.type })
  return error ? { error: 'No se pudo subir la captura.' } : { path }
}

export async function removeCapture(supabase: Client, path: string | null | undefined) {
  if (path) await supabase.storage.from('evidence').remove([path])
}
