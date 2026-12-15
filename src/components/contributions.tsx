'use client'
import { useEffect, useRef, useState } from 'react'
import { contributions } from '@/lib/domain/points'
import { LEVELS, Legend } from './legend'

const DAY = 86_400_000
const month = new Intl.DateTimeFormat('es', { month: 'short', timeZone: 'UTC' })

/** Ocupa todo el ancho: hasta un año del equipo o 26 semanas de una persona. Con varias se filtra con una lista. */
export function Contributions({ people, today }: { people: { id: string; name: string; dates: string[] }[]; today: string }) {
  const [who, setWho] = useState<string | null>(null)
  const [{ weeks, cell }, setSize] = useState({ weeks: 26, cell: 18 })
  const box = useRef<HTMLDivElement>(null)
  const team = people.length > 1

  useEffect(() => {
    const host = box.current!
    const observer = new ResizeObserver(() => {
      const target = innerWidth <= 700 ? 22 : team ? 24 : 34
      const free = host.clientWidth - 36 // lo que ocupan los nombres de los días
      const weeks = Math.max(8, Math.min(team ? 52 : 26, Math.floor(free / target)))
      setSize({ weeks, cell: Math.max(14, Math.min(38, Math.floor((free - (weeks - 1) * 4) / weeks))) })
    })
    observer.observe(host)
    return () => observer.disconnect()
  }, [team])
  // Si aun así no caben, se muestra lo más reciente.
  useEffect(() => { box.current!.scrollLeft = box.current!.scrollWidth }, [weeks])

  const dates = people.filter((p) => !who || p.id === who).flatMap((p) => p.dates)
  const grid = contributions(dates, today, weeks)
  const monday = Date.parse(today) - ((new Date(today).getUTCDay() + 6) % 7) * DAY
  const start = (week: number) => new Date(monday - (weeks - 1 - week) * 7 * DAY)

  return (
    <>
      {team && (
        <select className="who" aria-label="Ver las contribuciones de" value={who ?? ''} onChange={(e) => setWho(e.target.value || null)}>
          <option value="">Todo el equipo</option>
          {people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      )}
      <div ref={box} className="year" style={{ '--cell': `${cell}px` } as React.CSSProperties}>
        <div className="months">
          {/* La primera columna no se rotula si el mes cambia enseguida: se encimarían. */}
          {grid.map((_, w) => <span key={w}>{(w === 0 ? start(0).getUTCMonth() === start(2).getUTCMonth() : start(w).getUTCMonth() !== start(w - 1).getUTCMonth()) ? month.format(start(w)) : ''}</span>)}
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
