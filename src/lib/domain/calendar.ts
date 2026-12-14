const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10)
const DAY = 86_400_000

/** Mes pedido en la dirección (`AAAA-MM`); si no es válido, el actual. */
export function readMonth(value: unknown, today: string): string {
  return typeof value === 'string' && /^20\d\d-(0[1-9]|1[0-2])$/.test(value) ? value : today.slice(0, 7)
}

export function shiftMonth(month: string, step: number): string {
  const [year, number] = month.split('-').map(Number)
  return iso(Date.UTC(year, number - 1 + step, 1)).slice(0, 7)
}

/** Semanas completas de lunes a domingo, con los días vecinos marcados. */
export function monthGrid(month: string): { date: string; inMonth: boolean }[] {
  const [year, number] = month.split('-').map(Number)
  const first = Date.UTC(year, number - 1, 1)
  const before = (new Date(first).getUTCDay() + 6) % 7
  const days = new Date(Date.UTC(year, number, 0)).getUTCDate()
  return Array.from({ length: Math.ceil((before + days) / 7) * 7 }, (_, i) => {
    const date = iso(first + (i - before) * DAY)
    return { date, inMonth: date.startsWith(month) }
  })
}
