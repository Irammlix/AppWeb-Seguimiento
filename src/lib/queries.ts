import 'server-only'
import type { CtfRow, RecordRow } from './domain/types'
import { createClient } from './supabase/server'

/** Todos los registros y CTFs del equipo, paginando para no toparse con el máximo de 1000 filas. */
export async function loadTeamData(): Promise<{ records: RecordRow[]; ctfs: CtfRow[] }> {
  const supabase = await createClient()
  const records: RecordRow[] = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from('records')
      .select('id, author_id, kind, platform, name, category, difficulty, help, done_on, ctf_id')
      .order('id').range(from, from + 999).returns<RecordRow[]>()
    if (error) throw new Error('No se pudieron cargar los registros')
    records.push(...data)
    if (data.length < 1000) break
  }
  const { data, error } = await supabase.from('ctfs')
    .select('id, format, starts_on, ends_on, place, total_teams, planned_challenges, ctf_participants(member_id)')
  if (error) throw new Error('No se pudieron cargar los CTFs')
  const ctfs = data.map(({ ctf_participants, ...c }) => ({ ...c, participant_ids: ctf_participants.map((p) => p.member_id) })) as CtfRow[]
  return { records, ctfs }
}
