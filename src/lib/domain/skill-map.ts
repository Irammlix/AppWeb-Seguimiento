import { CATEGORIES, DIFFICULTY, HELP, type Category } from './constants'
import type { RecordRow } from './types'

const emptyMap = () => Object.fromEntries(CATEGORIES.map((c) => [c, 0])) as Record<Category, number>
export const score = (r: RecordRow) => (r.kind === 'reto' && r.difficulty && r.help ? DIFFICULTY[r.difficulty] * HELP[r.help] : 0)

export function skillMap(records: RecordRow[]): Record<Category, number> {
  const map = emptyMap()
  for (const r of records) map[r.category] += score(r)
  return map
}

export function teamMap(records: RecordRow[]): { category: Category; total: number; strongest: string | null; gap: boolean }[] {
  // Un reto de CTF resuelto entre varias cuenta una vez, con su mayor valor.
  const best = new Map<string, RecordRow>()
  for (const r of records.filter((r) => r.kind === 'reto')) {
    const key = r.ctf_id ? `${r.ctf_id}|${r.name.trim().toLowerCase()}` : r.id
    const current = best.get(key)
    if (!current || score(r) > score(current)) best.set(key, r)
  }
  const totals = skillMap([...best.values()])
  const members = [...new Set(records.map((r) => r.author_id))]
  const perMember = members.map((id) => ({ id, map: skillMap(records.filter((r) => r.author_id === id)) }))
  return CATEGORIES.map((category) => {
    const top = perMember.toSorted((a, b) => b.map[category] - a.map[category])[0]
    return {
      category,
      total: totals[category],
      strongest: top && top.map[category] > 0 ? top.id : null,
      gap: totals[category] === 0,
    }
  })
}
