import { describe, expect, it } from 'vitest'
import { ago, daysUntil, greetings, mission, streak } from '@/lib/domain/guide'
import { detectImage } from '@/lib/domain/avatar'
import type { RecordRow } from '@/lib/domain/types'

const rec = (done_on: string, extra: Partial<RecordRow> = {}): RecordRow => ({
  id: done_on, author_id: 'a', kind: 'reto', platform: 'picoctf', name: 'x', category: 'web',
  difficulty: 'facil', help: 'sola', done_on, ctf_id: null, ...extra,
})

describe('streak', () => {
  it('cuenta días seguidos hasta hoy, sin sumar dos del mismo día', () => {
    expect(streak(['2026-03-01', '2026-02-28', '2026-02-28'], '2026-03-01')).toBe(2)
  })
  it('sigue viva si ayer hubo registro y hoy todavía no', () => {
    expect(streak(['2026-02-28', '2026-02-27'], '2026-03-01')).toBe(2)
  })
  it('se corta al faltar un día entero', () => {
    expect(streak(['2026-02-27'], '2026-03-01')).toBe(0)
  })
})

describe('mission', () => {
  it('sin registros invita a registrar el primero', () => {
    expect(mission([], '2026-03-01')).toBe('Registra tu primer reto y empieza tu racha.')
  })
  it('pide la categoría principal con menos puntos', () => {
    const all = (['web', 'crypto', 'forense', 'reversing', 'osint'] as const).map((category) => rec('2026-02-28', { id: category, category }))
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

describe('greetings', () => {
  const today = '2026-03-10'
  const audios = (mine: RecordRow[], days: number | null = null) => greetings(mine, mine.map((r) => r.done_on), today, days).map((l) => l.audio)
  const text = (mine: RecordRow[], audio: number, days: number | null = null) =>
    greetings(mine, mine.map((r) => r.done_on), today, days).find((l) => l.audio === audio)?.text

  it('sin registros solo reta a la nueva, y suma el CTF si lo hay', () => {
    expect(audios([])).toEqual([0])
    expect(audios([], 5)).toEqual([0, 3])
  })
  it('la frase de la nueva desaparece si hoy ya registró', () => expect(audios([rec(today)])).not.toContain(0))
  it('nombra la categoría más floja con su número', () => {
    expect(text([rec(today)], 1)).toBe('Todavía nada de Crypto. Ve por ella.')
    const all = (['web', 'web', 'forense', 'forense', 'reversing', 'reversing', 'osint', 'osint', 'crypto', 'crypto', 'pwn'] as const)
      .map((category, i) => rec(today, { id: String(i), category }))
    expect(text(all, 1)).toBe('¿Solo 1 reto de Pwn? Yo sé que puedes más.')
  })
  it('habla de racha desde dos días', () => {
    expect(text([rec(today), rec('2026-03-09')], 2)).toBe('2 días seguidos. No me falles hoy.')
    expect(audios([rec(today)])).not.toContain(2)
  })
  it('cuenta los días del CTF, también hoy y mañana', () => {
    expect(text([], 3, 5)).toBe('En 5 días hay CTF. Llega con hambre.')
    expect(text([], 3, 1)).toBe('Mañana hay CTF. Llega con hambre.')
    expect(text([], 3, 0)).toBe('Hoy hay CTF. Llega con hambre.')
  })
  it('solo felicita por forense si es lo más fuerte', () => {
    expect(audios([rec(today, { category: 'forense' })])).toContain(4)
    expect(audios([rec(today)])).not.toContain(4)
  })
})

describe('ago', () => {
  it('dice hace cuánto en días de calendario', () => {
    expect(ago('2026-03-10', '2026-03-10')).toBe('hoy')
    expect(ago('2026-03-09', '2026-03-10')).toBe('ayer')
    expect(ago('2026-02-28', '2026-03-10')).toBe('hace 10 días')
  })
})
