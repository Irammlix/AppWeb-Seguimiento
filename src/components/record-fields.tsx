import { CATEGORIES, DIFFICULTIES, HELPS, KINDS, LABELS, PLATFORMS } from '@/lib/domain/constants'
import { todayLima } from '@/lib/domain/dates'
import { CaptureInput } from './capture-input'

export type RecordDefaults = Partial<Record<'kind' | 'platform' | 'name' | 'category' | 'difficulty' | 'help' | 'evidence_url' | 'capture_path' | 'done_on' | 'notes' | 'ctf_id', string | null>>

function Options({ values, labels }: { values: readonly string[]; labels: Record<string, string> }) {
  return values.map((v) => <option key={v} value={v}>{labels[v]}</option>)
}

export function RecordFields({ values = {}, ctfs }: { values?: RecordDefaults; ctfs: { id: string; name: string }[] }) {
  return (
    <>
      <label>Tipo<select name="kind" defaultValue={values.kind ?? 'reto'}><Options values={KINDS} labels={LABELS.kind} /></select></label>
      <label>Nombre del reto<input name="name" required maxLength={120} defaultValue={values.name ?? ''} /></label>
      <label>Plataforma<select name="platform" defaultValue={values.platform ?? 'tryhackme'}><Options values={PLATFORMS} labels={LABELS.platform} /></select></label>
      <label>Categoría<select name="category" defaultValue={values.category ?? 'web'}><Options values={CATEGORIES} labels={LABELS.category} /></select></label>
      <label>Dificultad<select name="difficulty" defaultValue={values.difficulty ?? ''}><option value="">—</option><Options values={DIFFICULTIES} labels={LABELS.difficulty} /></select></label>
      <label>Ayuda<select name="help" defaultValue={values.help ?? ''}><option value="">—</option><Options values={HELPS} labels={LABELS.help} /></select></label>
      <label>Enlace de evidencia (opcional)<input name="evidence_url" type="url" maxLength={2048} placeholder="https://" defaultValue={values.evidence_url ?? ''} /></label>
      <CaptureInput />
      {values.capture_path && <label className="check"><input type="checkbox" name="remove_capture" />Quitar la captura guardada</label>}
      <label>Fecha<input name="done_on" type="date" required max={todayLima()} defaultValue={values.done_on ?? todayLima()} /></label>
      <label>CTF (opcional)<select name="ctf_id" defaultValue={values.ctf_id ?? ''}><option value="">Ninguno</option>{ctfs.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      <label>Notas<textarea name="notes" rows={3} maxLength={2000} defaultValue={values.notes ?? ''} /></label>
      <button>Guardar</button>
    </>
  )
}
