import { describe, expect, it } from 'vitest'
import { describeChange } from '@/lib/domain/history'

describe('frases del historial', () => {
  it('dice qué pasó y con qué', () => {
    expect(describeChange({ table_name: 'records', action: 'INSERT', old: null, new: { name: 'Lame' } })).toBe('creó un registro: Lame')
    expect(describeChange({ table_name: 'ctfs', action: 'DELETE', old: { name: 'Patriot' }, new: null })).toBe('borró un CTF: Patriot')
    expect(describeChange({ table_name: 'module_progress', action: 'INSERT', old: null, new: { module: 'footprinting' } })).toBe('completó un módulo: footprinting')
  })
  it('distingue desactivar y revisar de editar', () => {
    expect(describeChange({ table_name: 'profiles', action: 'UPDATE', old: { active: true }, new: { active: false, display_name: 'Ana' } })).toBe('desactivó una cuenta: Ana')
    expect(describeChange({ table_name: 'records', action: 'UPDATE', old: { review_status: 'a' }, new: { review_status: 'b', name: 'Lame' } })).toBe('revisó un registro: Lame')
  })
})
