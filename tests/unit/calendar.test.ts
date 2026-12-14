import { expect, test } from 'vitest'
import { monthGrid, readMonth, shiftMonth } from '../../src/lib/domain/calendar'

test('diciembre de 2026 va del 30 de noviembre al 3 de enero', () => {
  const grid = monthGrid('2026-12')
  expect(grid).toHaveLength(35)
  expect(grid[0]).toEqual({ date: '2026-11-30', inMonth: false })
  expect(grid.at(-1)).toEqual({ date: '2027-01-03', inMonth: false })
})

test('un mes inventado cae al actual y las flechas cruzan de año', () => {
  expect(readMonth('abc', '2026-12-14')).toBe('2026-12')
  expect(readMonth('2026-13', '2026-12-14')).toBe('2026-12')
  expect(shiftMonth('2026-12', 1)).toBe('2027-01')
  expect(shiftMonth('2027-01', -1)).toBe('2026-12')
})
