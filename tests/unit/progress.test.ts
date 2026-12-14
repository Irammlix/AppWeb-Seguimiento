import { describe, expect, it } from 'vitest'
import { autonomy, monthSummary } from '@/lib/domain/progress'
import { skillMap, teamMap } from '@/lib/domain/skill-map'
import type { RecordRow } from '@/lib/domain/types'

let n = 0
const reto = (over: Partial<RecordRow> = {}): RecordRow => ({
  id: `r${++n}`, author_id: 'ana', kind: 'reto', platform: 'htb', name: `reto ${n}`, category: 'web',
  difficulty: 'facil', help: 'sola', done_on: '2026-12-01', ctf_id: null, ...over,
})
const today = '2026-12-14'

describe('skillMap', () => {
  it('pondera dificultad por ayuda', () =>
    expect(skillMap([reto({ difficulty: 'dificil', help: 'pistas' })]).web).toBeCloseTo(1.8))
  it('no suma avances', () =>
    expect(Object.values(skillMap([reto({ kind: 'avance', difficulty: null, help: null })])).every((v) => v === 0)).toBe(true))
})

describe('teamMap', () => {
  const shared = { ctf_id: 'c1', name: 'Flag', platform: 'ctf' as const }
  const records = [reto({ ...shared, help: 'writeup' }), reto({ ...shared, author_id: 'bea', name: ' flag ' })]
  it('cuenta una vez el reto de CTF compartido, con su mayor valor', () =>
    expect(teamMap(records).find((c) => c.category === 'web')).toMatchObject({ total: 1, strongest: 'bea', gap: false }))
  it('cada mapa personal lo suma', () => expect(skillMap(records.filter((r) => r.author_id === 'ana')).web).toBeCloseTo(0.3))
  it('marca huecos', () =>
    expect(teamMap(records).find((c) => c.category === 'pwn')).toMatchObject({ total: 0, strongest: null, gap: true }))
})

describe('autonomy', () => {
  it('sin datos devuelve null, nunca NaN', () => expect(autonomy([], 'ana', today)).toEqual({ current: null, previous: null }))
  it('separa la ventana actual de la anterior', () =>
    expect(autonomy([reto(), reto({ help: 'writeup' }), reto({ done_on: '2026-08-10' })], 'ana', today)).toEqual({ current: 50, previous: 100 }))
})

describe('monthSummary', () => {
  it('compara este mes con el anterior, también en enero', () => {
    const records = [reto({ done_on: '2027-01-05' }), reto({ done_on: '2026-12-30' }), reto({ done_on: '2026-12-02' })]
    expect(monthSummary(records, 'ana', '2027-01-10')).toEqual({ thisMonth: 1, lastMonth: 2 })
  })
})
