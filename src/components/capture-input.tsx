'use client'
import { CAPTURE_MAX_BYTES } from '@/lib/domain/evidence'
import { shrinkImage } from '@/lib/shrink-image'

/** Campo de captura que la reduce antes de enviarla. El servidor la vuelve a comprobar. */
export function CaptureInput() {
  async function shrink(input: HTMLInputElement) {
    const file = input.files?.[0]
    if (!file) return input.setCustomValidity('')
    // Mientras se prepara, el formulario no se puede enviar.
    input.setCustomValidity('Preparando la captura, un momento.')
    const ready = await shrinkImage(file).catch(() => file)
    const files = new DataTransfer()
    files.items.add(ready)
    input.files = files.files
    input.setCustomValidity(ready.size > CAPTURE_MAX_BYTES ? 'La captura pesa más de 2 MB.' : '')
  }
  return (
    <label>Captura (opcional)<input name="capture" type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => void shrink(e.currentTarget)} /></label>
  )
}
