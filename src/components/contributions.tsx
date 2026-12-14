'use client'
import { useEffect, useRef, useState } from 'react'
import { contributions } from '@/lib/domain/points'
import { LEVELS, Legend } from './legend'

const DAY = 86_400_000
const month = new Intl.DateTimeFormat('es', { month: 'short', timeZone: 'UTC' })

/** Cuadros grandes: 26 semanas, o menos si no caben. Con varias personas se puede filtrar. */
export function Contributions({ people, today }: { people: { id: string; name: string; dates: string[] }[]; today: string }) {
  const [who, setWho] = useState<string | null>(null)
  const [weeks, setWeeks] = useState(26)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const host = box.current!
    const observer = new ResizeObserver(() => {
      const cell = innerWidth <= 700 ? 22 : 34
      setWeeks(Math.max(8, Math.min(26, Math.floor((host.clientWidth - 40) / cell))))
    })
    observer.observe(host)
    return () => observer.disconnect()
  }, [])
  // Si aun así no caben, se muestra lo más reciente.
  useEffect(() => { box.current!.scrollLeft = box.current!.scrollWidth }, [weeks])

  const dates = people.filter((p) => !who || p.id === who).flatMap((p) => p.dates)
  const grid = contributions(dates, today, weeks)
  const monday = Date.parse(today) - ((new Date(today).getUTCDay() + 6) % 7) * DAY
  const start = (week: number) => new Date(monday - (weeks - 1 - week) * 7 * DAY)

  return (
    <>
      {people.length > 1 && (
        <div className="who">
          {[{ id: null, name: 'Todo el equipo' }, ...people].map((p) => (
            <button type="button" className="secondary" key={p.id ?? 'all'} aria-pressed={who === p.id} onClick={() => setWho(p.id)}>{p.name}</button>
          ))}
        </div>
      )}
      <div ref={box} className="year">
        <div className="months">
          {grid.map((_, w) => <span key={w}>{w === 0 || start(w).getUTCMonth() !== start(w - 1).getUTCMonth() ? month.format(start(w)) : ''}</span>)}
        </div>
        <div className="body">
          <div className="days"><span>lun</span><span /><span>mié</span><span /><span>vie</span><span /><span>dom</span></div>
          <div className="squares" role="img" aria-label={`${dates.length} actividades registradas en total`}>
            {grid.flatMap((column, w) => column.map((n, d) => {
              const date = new Date(start(w).getTime() + d * DAY).toISOString().slice(0, 10)
              return <i key={date} title={`${date}: ${n}`} style={{ background: LEVELS[Math.min(n, 4)] }} />
            }))}
          </div>
        </div>
      </div>
      <Legend from="0 retos" to="4 o más" />
    </>
  )
}
