import 'server-only'
import type { CtfRow, ModuleRow, RecordRow } from './domain/types'
import { createClient } from './supabase/server'

/** Pagina para no toparse con el máximo de 1000 filas. */
async function all<T>(page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>, what: string): Promise<T[]> {
  const rows: T[] = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await page(from, from + 999)
    if (error || !data) throw new Error(`No se pudieron cargar los ${what}`)
    rows.push(...data)
    if (data.length < 1000) return rows
  }
}

/** Integrantes activas, por nombre visible. */
export async function loadMembers() {
  const supabase = await createClient()
  const { data, error } = await supabase.from('profiles').select('id, display_name, username, has_avatar').eq('active', true).order('display_name')
  if (error) throw new Error('No se pudo cargar el equipo')
  return data as { id: string; display_name: string; username: string | null; has_avatar: boolean }[]
}

/** Todos los registros, módulos y CTFs del equipo. */
export async function loadTeamData(): Promise<{ records: RecordRow[]; modules: ModuleRow[]; ctfs: CtfRow[] }> {
  const supabase = await createClient()
  const [records, modules, ctfRows] = await Promise.all([
    all<RecordRow>((from, to) => supabase.from('records')
      .select('id, author_id, kind, platform, name, category, difficulty, help, done_on, ctf_id, evidence_url, capture_path')
      .order('id').range(from, to).returns<RecordRow[]>(), 'registros'),
    all<ModuleRow>((from, to) => supabase.from('module_progress')
      .select('member_id, module, done_on, evidence_url, capture_path').order('id').range(from, to), 'módulos'),
    supabase.from('ctfs').select('id, format, starts_on, ends_on, place, total_teams, planned_challenges, ctf_participants(member_id)'),
  ])
  if (ctfRows.error) throw new Error('No se pudieron cargar los CTFs')
  const ctfs = ctfRows.data.map(({ ctf_participants, ...c }) => ({ ...c, participant_ids: ctf_participants.map((p) => p.member_id) })) as CtfRow[]
  return { records, modules, ctfs }
}
