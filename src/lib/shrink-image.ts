/** Reduce la captura en el navegador: lado mayor de 1600 px como máximo, en WebP. Lanza si no es una imagen. */
export async function shrinkImage(file: File): Promise<File> {
  const image = await createImageBitmap(file)
  const scale = Math.min(1, 1600 / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(image.width * scale)
  canvas.height = Math.round(image.height * scale)
  canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height)
  image.close()
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/webp', 0.8))
  if (!blob) throw new Error('No se pudo reducir')
  return new File([blob], 'captura.webp', { type: blob.type })
}
