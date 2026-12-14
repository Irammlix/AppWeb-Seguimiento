import { describe, expect, it } from 'vitest'
import { daysUntil, mission, streak } from '@/lib/domain/guide'
import { detectImage } from '@/lib/domain/avatar'
import type { RecordRow } from '@/lib/domain/types'

const rec = (done_on: string, extra: Partial<RecordRow> = {}): RecordRow => ({
  id: done_on, author_id: 'a', kind: 'reto', platform: 'picoctf', name: 'x', category: 'web',
  difficulty: 'facil', help: 'sola', done_on, ctf_id: null, ...extra,
})

describe('streak', () => {
  it('cuenta días seguidos hasta hoy, sin sumar dos del mismo día', () => {
    expect(streak([rec('2026-03-01'), rec('2026-02-28'), rec('2026-02-28')], '2026-03-01')).toBe(2)
  })
  it('sigue viva si ayer hubo registro y hoy todavía no', () => {
    expect(streak([rec('2026-02-28'), rec('2026-02-27')], '2026-03-01')).toBe(2)
  })
  it('se corta al faltar un día entero', () => {
    expect(streak([rec('2026-02-27')], '2026-03-01')).toBe(0)
  })
})

describe('mission', () => {
  it('sin registros invita a registrar el primero', () => {
    expect(mission([], '2026-03-01')).toBe('Registra tu primer reto y empieza tu racha.')
  })
  it('pide la categoría principal con menos puntos', () => {
    const all = (['web', 'crypto', 'forense', 'reversing', 'osint', 'misc'] as const).map((category) => rec('2026-02-28', { id: category, category }))
    expect(mission(all, '2026-03-01')).toBe('Resuelve 1 reto de Pwn y mantén tu racha.')
  })
  it('si hoy ya hay registro, felicita', () => {
    expect(mission([rec('2026-03-01')], '2026-03-01')).toBe('Misión cumplida por hoy. Vuelve mañana.')
  })
})

describe('daysUntil', () => {
  it('cuenta días de calendario y nunca baja de cero', () => {
    expect(daysUntil('2026-03-02', '2026-02-28')).toBe(2)
    expect(daysUntil('2026-02-20', '2026-02-28')).toBe(0)
  })
})

describe('detectImage', () => {
  const bytes = (...b: number[]) => new Uint8Array([...b, 0, 0, 0, 0, 0, 0, 0, 0])
  it('reconoce PNG, JPEG y WebP por su contenido', () => {
    expect(detectImage(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))).toBe('image/png')
    expect(detectImage(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe('image/jpeg')
    expect(detectImage(new TextEncoder().encode('RIFF0000WEBPVP8 '))).toBe('image/webp')
  })
  it('rechaza SVG, texto y archivos vacíos', () => {
    expect(detectImage(new TextEncoder().encode('<svg onload="x()">'))).toBeNull()
    expect(detectImage(new Uint8Array())).toBeNull()
  })
})
