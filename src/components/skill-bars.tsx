import { CATEGORIES, LABELS, type Category } from '@/lib/domain/constants'

export function SkillBars({ values, notes = {} }: {
  values: Record<Category, number>; notes?: Partial<Record<Category, string>>
}) {
  const max = Math.max(1, ...Object.values(values))
  return (
    <div className="skills">
      {CATEGORIES.map((c) => (
        <div className="skill" key={c}>
          <span>{LABELS.category[c]}{notes[c] && <small className="muted">{notes[c]}</small>}</span>
          <div className="bar"><i style={{ width: `${(values[c] / max) * 100}%` }} /></div>
          <span>{Math.round(values[c] * 10) / 10}</span>
        </div>
      ))}
    </div>
  )
}
