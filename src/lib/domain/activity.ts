import { LABELS } from './constants'
import { MODULE_NAMES } from './routes'
import { score } from './skill-map'
import type { ModuleRow, RecordRow } from './types'

export type Activity = {
  key: string; memberId: string; kind: 'reto' | 'avance' | 'modulo'; what: string; prize: string; done_on: string; noEvidence: boolean
}

const points = (value: number) => {
  const rounded = Math.round(value * 10) / 10
  return `+${rounded} ${rounded === 1 ? 'punto' : 'puntos'}`
}

/** Retos, avances y módulos juntos, lo más reciente primero. */
export function activity(records: RecordRow[], modules: ModuleRow[]): Activity[] {
  return [
    ...records.map((r): Activity => ({
      key: r.id, memberId: r.author_id, kind: r.kind, what: `${r.name}, ${LABELS.category[r.category]}`,
      prize: r.kind === 'reto' ? points(score(r)) : 'Avance', done_on: r.done_on, noEvidence: !r.evidence_url && !r.capture_path,
    })),
    ...modules.map((m): Activity => ({
      key: `${m.member_id}/${m.module}`, memberId: m.member_id, kind: 'modulo', what: MODULE_NAMES[m.module] ?? m.module,
      prize: 'Módulo', done_on: m.done_on, noEvidence: !m.evidence_url && !m.capture_path,
    })),
  ].sort((a, b) => b.done_on.localeCompare(a.done_on))
}
