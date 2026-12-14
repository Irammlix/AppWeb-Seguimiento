import { CATEGORIES, LABELS, type Category } from '@/lib/domain/constants'

export function SkillBars({ values, notes = {} }: { values: Record<Category, number>; notes?: Partial<Record<Category, string>> }) {
  const max = Math.max(1, ...Object.values(values))
  return (
    <div className="panel">
      {CATEGORIES.map((c) => (
        <div key={c}>
          <div>{LABELS.category[c]} <span className="muted">· {Math.round(values[c] * 10) / 10}{notes[c] && ` · ${notes[c]}`}</span></div>
          <div className="bar"><i style={{ width: `${(values[c] / max) * 100}%` }} /></div>
        </div>
      ))}
    </div>
  )
}
