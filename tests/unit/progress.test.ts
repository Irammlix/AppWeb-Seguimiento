import { describe, expect, it } from 'vitest'
import { monthSummary, progressSignals } from '@/lib/domain/progress'
import { skillMap, teamMap } from '@/lib/domain/skill-map'
import type { CtfRow, RecordRow } from '@/lib/domain/types'

let n = 0
const reto = (over: Partial<RecordRow> = {}): RecordRow => ({
  id: `r${++n}`, author_id: 'ana', kind: 'reto', platform: 'htb', name: `reto ${n}`, category: 'web',
  difficulty: 'facil', help: 'sola', done_on: '2026-12-01', ctf_id: null, ...over,
})
const ctf = (over: Partial<CtfRow> = {}): CtfRow => ({
  id: 'c1', format: 'jeopardy', starts_on: '2026-12-01', ends_on: '2026-12-02',
  place: null, total_teams: null, planned_challenges: null, participant_ids: ['ana'], ...over,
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

describe('progressSignals', () => {
  it('sin datos devuelve null, nunca NaN', () => {
    const signals = progressSignals([], [], 'ana', today)
    for (const signal of Object.values(signals)) expect(signal).toEqual({ current: null, previous: null })
  })
  it('autonomía y nivel', () => {
    const s = progressSignals([reto({ difficulty: 'media' }), reto({ help: 'writeup' })], [], 'ana', today)
    expect(s.autonomy.current).toBe(50)
    expect(s.level.current).toBe(2)
  })
  it('posición relativa y simulacro', () => {
    const ctfs = [ctf({ place: 200, total_teams: 1000 }), ctf({ id: 's1', format: 'simulacro', planned_challenges: 6 })]
    const records = [1, 2, 3, 4].map(() => reto({ ctf_id: 's1' }))
    const s = progressSignals(records, ctfs, 'ana', today)
    expect(s.ctfPosition.current).toBe(20)
    expect(s.drill.current).toBeCloseTo(66.7, 1)
    expect(s.ctfSolved.current).toBe(0)
  })
  it('separa la ventana anterior', () => {
    const s = progressSignals([reto({ done_on: '2026-08-10' })], [], 'ana', today)
    expect(s.autonomy).toEqual({ current: null, previous: 100 })
  })
  it('huecos: categorías sin retos acumuladas', () =>
    expect(progressSignals([reto()], [], 'ana', today).gaps).toEqual({ current: 5, previous: null }))
})

describe('monthSummary', () => {
  it('compara este mes con el anterior, también en enero', () => {
    const records = [reto({ done_on: '2027-01-05' }), reto({ done_on: '2026-12-30' }), reto({ done_on: '2026-12-02' })]
    expect(monthSummary(records, 'ana', '2027-01-10')).toEqual({ thisMonth: 1, lastMonth: 2 })
  })
})
