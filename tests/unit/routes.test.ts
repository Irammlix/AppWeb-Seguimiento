import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { ROUTE_IDS, ROUTES, routeProgress, slug } from '@/lib/domain/routes'

describe('rutas de HTB', () => {
  it.each([['cjca', 20], ['soc', 15], ['pent', 28], ['web', 20], ['ad', 15], ['ai', 12]] as const)(
    '%s tiene %i módulos sin repetir', (id, total) => {
      expect(ROUTES[id].modules).toHaveLength(total)
      expect(new Set(ROUTES[id].modules.map(slug)).size).toBe(total)
    })

  it('cada módulo tiene su icono', () => {
    const missing = ROUTE_IDS.flatMap((id) => ROUTES[id].modules.map(slug)).filter((s) => !existsSync(`public/modulos/${s}.svg`))
    expect(missing).toEqual([])
  })

  it('slug sin símbolos ni guiones al borde', () =>
    expect(slug('Windows Event Logs & Finding Evil')).toBe('windows-event-logs-finding-evil'))
})

describe('routeProgress', () => {
  const at = (i: number) => slug(ROUTES.cjca.modules[i])
  it('sin avance, el actual es el primero', () =>
    expect(routeProgress('cjca', new Set())).toEqual({ current: 0, done: 0, total: 20 }))
  it('con un hueco, el actual es el hueco', () =>
    expect(routeProgress('cjca', new Set([at(0), at(2)]))).toEqual({ current: 1, done: 2, total: 20 }))
  it('ruta terminada', () =>
    expect(routeProgress('ai', new Set(ROUTES.ai.modules.map(slug)))).toEqual({ current: null, done: 12, total: 12 }))
  it('ignora módulos de otras rutas', () =>
    expect(routeProgress('cjca', new Set(['no-es-de-aqui'])).done).toBe(0))
})
