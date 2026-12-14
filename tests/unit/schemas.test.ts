import { describe, expect, it } from 'vitest'
import { todayLima } from '@/lib/domain/dates'
import { ctfSchema, recordSchema } from '@/lib/domain/schemas'

const base = { kind: 'reto', platform: 'htb', name: '  Example  ', category: 'web',
  difficulty: 'facil', help: 'sola', evidence_url: 'https://example.com/w', done_on: '2026-01-10' }
const ctf = { name: 'X', starts_on: '2026-01-01', ends_on: '2026-01-02', format: 'jeopardy' }

describe('recordSchema', () => {
  it('recorta el nombre', () => expect(recordSchema.parse(base).name).toBe('Example'))

  it.each(['http://example.com', 'javascript:alert(1)', 'https://u:p@example.com', 'no-es-url', 'https://a b.com'])(
    'rechaza el enlace %s', (url) => expect(recordSchema.safeParse({ ...base, evidence_url: url }).success).toBe(false))

  it.each([undefined, ''])('la evidencia es opcional (%o)', (evidence_url) =>
    expect(recordSchema.safeParse({ ...base, evidence_url }).success).toBe(true))

  it.each(['misc', 'logs_siem', 'respuesta_incidentes', 'malware'])('rechaza la categoría retirada %s', (category) =>
    expect(recordSchema.safeParse({ ...base, category }).success).toBe(false))

  it('exige dificultad y ayuda en un reto', () => {
    expect(recordSchema.safeParse({ ...base, difficulty: undefined }).success).toBe(false)
    expect(recordSchema.safeParse({ ...base, help: undefined }).success).toBe(false)
  })

  it('no las exige en un avance', () =>
    expect(recordSchema.safeParse({ ...base, kind: 'avance', difficulty: undefined, help: undefined }).success).toBe(true))

  it('rechaza fechas futuras o imposibles', () => {
    expect(recordSchema.safeParse({ ...base, done_on: '2999-01-01' }).success).toBe(false)
    expect(recordSchema.safeParse({ ...base, done_on: '2026-02-30' }).success).toBe(false)
  })
})

describe('todayLima', () => {
  it('usa la fecha de Lima aunque en UTC ya sea mañana', () =>
    expect(todayLima(new Date('2026-03-02T03:00:00Z'))).toBe('2026-03-01'))
})

describe('ctfSchema', () => {
  it('acepta un CTF sin resultado', () => expect(ctfSchema.safeParse(ctf).success).toBe(true))

  it.each([{ place: 0 }, { place: 5, total_teams: 4 }, { ends_on: '2025-12-31' }, { format: 'simulacro' }])(
    'rechaza %o', (bad) => expect(ctfSchema.safeParse({ ...ctf, ...bad }).success).toBe(false))

  it('acepta un simulacro con retos planteados', () =>
    expect(ctfSchema.safeParse({ ...ctf, format: 'simulacro', planned_challenges: 6 }).success).toBe(true))
})
