import { describe, expect, it } from 'vitest'
import { streak } from '@/lib/domain/guide'
import { contributions, ranking, teamGoal, weekPoints, weekStart } from '@/lib/domain/points'
import type { RecordRow } from '@/lib/domain/types'

// En diciembre de 2026, el lunes es 14 y el domingo 20.
const MONDAY = '2026-12-14'
const SUNDAY = '2026-12-20'
let n = 0
const reto = (done_on: string, extra: Partial<RecordRow> = {}): RecordRow => ({
  id: `p${++n}`, author_id: 'ana', kind: 'reto', platform: 'htb', name: `r${n}`, category: 'web',
  difficulty: 'media', help: 'sola', done_on, ctf_id: null, ...extra,
})

describe('weekStart', () => {
  it('el lunes es su propio inicio y el domingo pertenece a la semana que termina', () => {
    expect(weekStart(MONDAY)).toBe(MONDAY)
    expect(weekStart(SUNDAY)).toBe(MONDAY)
    expect(weekStart('2026-12-13')).toBe('2026-12-07')
  })
})

describe('weekPoints', () => {
  const records = [reto(SUNDAY, { help: 'writeup' }), reto(MONDAY), reto('2026-12-13'), reto(MONDAY, { author_id: 'bea' }),
    reto(MONDAY, { kind: 'avance', difficulty: null, help: null })]
  it('suma solo lo propio de la semana: dificultad por ayuda', () => expect(weekPoints(records, 'ana', SUNDAY)).toBe(2.6))
  it('el lunes siguiente empieza en cero', () => expect(weekPoints(records, 'ana', '2026-12-21')).toBe(0))
})

describe('ranking', () => {
  it('ordena por puntos y el empate comparte puesto', () => {
    const records = [reto(MONDAY, { author_id: 'bea' }), reto(MONDAY, { author_id: 'ana' }), reto(MONDAY, { author_id: 'cloe', difficulty: 'insana' })]
    expect(ranking(['ana', 'bea', 'cloe', 'dani'], records, MONDAY)).toEqual([
      { memberId: 'cloe', points: 4, place: 1 }, { memberId: 'ana', points: 2, place: 2 },
      { memberId: 'bea', points: 2, place: 2 }, { memberId: 'dani', points: 0, place: 4 },
    ])
  })
  it('sin integrantes devuelve vacío', () => expect(ranking([], [], MONDAY)).toEqual([]))
})

describe('teamGoal', () => {
  const records = [reto(MONDAY), reto(SUNDAY), reto('2026-12-13'), reto(MONDAY, { kind: 'avance' })]
  it('cuenta los retos de la semana y los días que quedan, hoy incluido', () => {
    expect(teamGoal(records, SUNDAY)).toEqual({ done: 2, goal: 20, daysLeft: 1 })
    expect(teamGoal(records, MONDAY)).toEqual({ done: 1, goal: 20, daysLeft: 7 })
  })
  it('sin registros', () => expect(teamGoal([], MONDAY).done).toBe(0))
})

describe('contributions', () => {
  it('una columna por semana, la última es la actual', () => {
    const grid = contributions(['2026-12-07', MONDAY, MONDAY, '2026-11-01'], MONDAY, 2)
    expect(grid).toEqual([[1, 0, 0, 0, 0, 0, 0], [2, 0, 0, 0, 0, 0, 0]])
  })
  it('sin fechas son ceros', () => expect(contributions([], MONDAY, 3).flat()).toEqual(Array(21).fill(0)))
})

describe('streak con retos y módulos', () => {
  it('recibe fechas y el lunes sigue la racha del domingo', () =>
    expect(streak(['2026-12-12', '2026-12-13', '2026-12-13'], MONDAY)).toBe(2))
})
