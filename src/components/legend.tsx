/** Escala de los dos mapas: nada, azul, violeta, rosa y dorado. */
export const LEVELS = ['#ffffff17', '#27345e', '#6d4a86', '#ff5d8f', '#f2c14e']

export function Legend({ from, to }: { from: string; to: string }) {
  return <div className="legend">{from} {LEVELS.map((color) => <i key={color} style={{ background: color }} />)} {to}</div>
}
