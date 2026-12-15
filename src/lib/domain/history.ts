export type Change = { table_name: string; action: string; old: Record<string, unknown> | null; new: Record<string, unknown> | null }

const THING: Record<string, string> = {
  profiles: 'una cuenta', records: 'un registro', ctfs: 'un CTF', ctf_participants: 'participantes de un CTF', module_progress: 'un módulo',
}
const VERB: Record<string, string> = { INSERT: 'creó', UPDATE: 'editó', DELETE: 'borró' }

/** Un cambio del historial como frase: "editó un registro: Nombre". */
export function describeChange({ table_name, action, old, new: now }: Change): string {
  const row = now ?? old ?? {}
  const name = row.name ?? row.display_name ?? row.module
  let verb = VERB[action] ?? action
  if (table_name === 'profiles' && action === 'UPDATE' && old && now && old.active !== now.active) verb = now.active ? 'reactivó' : 'desactivó'
  if (table_name === 'records' && action === 'UPDATE' && old && now && old.review_status !== now.review_status) verb = 'revisó'
  if (table_name === 'ctf_participants') verb = action === 'DELETE' ? 'quitó' : 'añadió'
  if (table_name === 'module_progress') verb = action === 'DELETE' ? 'desmarcó' : 'completó'
  return `${verb} ${THING[table_name] ?? table_name}${typeof name === 'string' && name ? `: ${name}` : ''}`
}
