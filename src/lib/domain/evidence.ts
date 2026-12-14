import { detectImage, type ImageType } from './avatar'

export const CAPTURE_MAX_BYTES = 2 * 1024 * 1024
export const CAPTURE_INVALID = 'La captura debe ser PNG, JPG o WebP de hasta 2 MB.'

/** Valida la captura por su contenido; el nombre que traiga no se usa para nada. */
export async function checkCapture(file: File): Promise<{ bytes: Uint8Array; type: ImageType } | { error: string }> {
  if (!file.size || file.size > CAPTURE_MAX_BYTES) return { error: CAPTURE_INVALID }
  const bytes = new Uint8Array(await file.arrayBuffer())
  const type = detectImage(bytes)
  return type ? { bytes, type } : { error: CAPTURE_INVALID }
}
