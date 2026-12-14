import { describe, expect, it } from 'vitest'
import { checkCapture } from '@/lib/domain/evidence'

const PNG_HEAD = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
const file = (size: number, head: number[] = PNG_HEAD, name = 'a.png') => {
  const bytes = new Uint8Array(size)
  bytes.set(head)
  return new File([bytes], name, { type: 'image/png' })
}

describe('checkCapture', () => {
  it('acepta una imagen de hasta 2 MB y dice su tipo real', async () =>
    expect(await checkCapture(file(2 * 1024 * 1024, [0xff, 0xd8, 0xff], '../../raro nombre.PHP'))).toMatchObject({ type: 'image/jpeg' }))
  it('rechaza 2 MB + 1', async () => expect(await checkCapture(file(2 * 1024 * 1024 + 1))).toHaveProperty('error'))
  it('rechaza texto disfrazado de .png', async () =>
    expect(await checkCapture(new File(['<svg onload="x()">'], 'a.png', { type: 'image/png' }))).toHaveProperty('error'))
  it('rechaza un archivo vacío', async () => expect(await checkCapture(new File([], 'a.png'))).toHaveProperty('error'))
})
