import { FORMATS, LABELS } from '@/lib/domain/constants'

export type CtfDefaults = Partial<Record<'name' | 'url' | 'starts_on' | 'ends_on' | 'format', string | null>> &
  Partial<Record<'place' | 'total_teams' | 'points' | 'planned_challenges', number | null>>

export function CtfFields({ values = {} }: { values?: CtfDefaults }) {
  return (
    <>
      <label>Nombre del CTF<input name="name" required maxLength={120} defaultValue={values.name ?? ''} /></label>
      <label>Enlace (opcional)<input name="url" type="url" placeholder="https://" defaultValue={values.url ?? ''} /></label>
      <label>Inicio<input name="starts_on" type="date" required defaultValue={values.starts_on ?? ''} /></label>
      <label>Fin<input name="ends_on" type="date" required defaultValue={values.ends_on ?? ''} /></label>
      <label>Formato<select name="format" defaultValue={values.format ?? 'jeopardy'}>{FORMATS.map((f) => <option key={f} value={f}>{LABELS.format[f]}</option>)}</select></label>
      <label>Retos planteados (simulacro)<input name="planned_challenges" type="number" min={1} max={100} defaultValue={values.planned_challenges ?? ''} /></label>
      <label>Puesto<input name="place" type="number" min={1} defaultValue={values.place ?? ''} /></label>
      <label>Total de equipos<input name="total_teams" type="number" min={1} defaultValue={values.total_teams ?? ''} /></label>
      <label>Puntos<input name="points" type="number" min={0} step="any" defaultValue={values.points ?? ''} /></label>
      <button>Guardar CTF</button>
    </>
  )
}
