import type { Signals } from '@/lib/domain/progress'

const ITEMS: { key: keyof Signals; label: string; suffix: string }[] = [
  { key: 'autonomy', label: 'Autonomía (resueltos sola)', suffix: ' %' },
  { key: 'level', label: 'Nivel sin ayuda (1 a 4)', suffix: '' },
  { key: 'gaps', label: 'Categorías sin tocar (menos es mejor)', suffix: '' },
  { key: 'ctfSolved', label: 'CTFs: retos resueltos', suffix: '' },
  { key: 'ctfPosition', label: 'CTFs: posición relativa (menos es mejor)', suffix: ' % superior' },
  { key: 'drill', label: 'Simulacro: resueltos', suffix: ' %' },
]

const show = (value: number | null, suffix: string) => (value === null ? '—' : `${Math.round(value * 10) / 10}${suffix}`)

export function SignalCards({ signals }: { signals: Signals }) {
  return (
    <div className="cards" data-testid="signals">
      {ITEMS.map(({ key, label, suffix }) => {
        const { current, previous } = signals[key]
        return (
          <div className="card" key={key}>
            <div>{label}</div>
            <div className="big">{current === null ? <span className="muted">Sin datos suficientes</span> : show(current, suffix)}</div>
            <div className="muted">3 meses antes: {show(previous, suffix)}</div>
          </div>
        )
      })}
    </div>
  )
}
