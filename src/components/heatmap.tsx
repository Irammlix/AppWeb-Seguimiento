import Link from 'next/link'
import { CATEGORIES, LABELS, type Category } from '@/lib/domain/constants'
import { LEVELS, Legend } from './legend'

const level = (n: number) => (n === 0 ? 0 : n < 3 ? 1 : n < 6 ? 2 : n < 12 ? 3 : 4)

/** Puntos por integrante y categoría. Una columna vacía es un hueco del equipo. */
export function Heatmap({ rows }: { rows: { id: string; name: string; username: string | null; map: Record<Category, number> }[] }) {
  return (
    <>
      <div className="scroll">
        <table className="heat">
          <thead><tr><th aria-label="Integrante" />{CATEGORIES.map((c) => <th key={c}>{LABELS.category[c]}</th>)}</tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <th scope="row" className="nick">{r.username ? <Link href={`/escuadron/${r.username}`}>{r.name}</Link> : r.name}</th>
                {CATEGORIES.map((c) => {
                  const value = Math.round(r.map[c] * 10) / 10
                  const l = level(value)
                  return <td key={c} style={{ background: LEVELS[l], color: l > 2 ? '#14213d' : undefined }}>{value || ''}</td>
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Legend from="nada" to="mucho" />
    </>
  )
}
