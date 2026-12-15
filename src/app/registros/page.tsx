import { z } from 'zod'
import { Capped } from '@/components/capped'
import { RecordCard, type ListedRecord } from '@/components/record-card'
import { CATEGORIES, LABELS, PLATFORMS } from '@/lib/domain/constants'
import { requireMember } from '@/lib/session'
import { createClient } from '@/lib/supabase/server'

const filterSchema = z.object({
  integrante: z.uuid().optional().catch(undefined),
  categoria: z.enum(CATEGORIES).optional().catch(undefined),
  plataforma: z.enum(PLATFORMS).optional().catch(undefined),
})

export default async function RecordsPage({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const me = await requireMember()
  const filters = filterSchema.parse(await searchParams)
  const supabase = await createClient()
  let query = supabase.from('records').select('*').order('done_on', { ascending: false }).order('created_at', { ascending: false }).limit(200)
  if (filters.integrante) query = query.eq('author_id', filters.integrante)
  if (filters.categoria) query = query.eq('category', filters.categoria)
  if (filters.plataforma) query = query.eq('platform', filters.plataforma)
  const [{ data: records }, { data: members }] = await Promise.all([
    query.returns<ListedRecord[]>(),
    supabase.from('profiles').select('id, display_name').order('display_name'),
  ])
  const names = new Map(members?.map((m) => [m.id, m.display_name]))
  return (
    <>
      <h1>{filters.integrante === me.id ? 'Mis retos' : 'Retos del equipo'}</h1>
      <form className="row panel">
        <label>Integrante<select name="integrante" defaultValue={filters.integrante ?? ''}><option value="">Todas</option>{members?.map((m) => <option key={m.id} value={m.id}>{m.display_name}</option>)}</select></label>
        <label>Categoría<select name="categoria" defaultValue={filters.categoria ?? ''}><option value="">Todas</option>{CATEGORIES.map((c) => <option key={c} value={c}>{LABELS.category[c]}</option>)}</select></label>
        <label>Plataforma<select name="plataforma" defaultValue={filters.plataforma ?? ''}><option value="">Todas</option>{PLATFORMS.map((p) => <option key={p} value={p}>{LABELS.platform[p]}</option>)}</select></label>
        <button className="secondary">Filtrar</button>
      </form>
      <p className="muted">{records?.length ? '' : 'Todavía no hay registros.'}</p>
      <div className="records">
        <Capped title={filters.integrante === me.id ? 'Mis retos' : 'Retos del equipo'} className="records" items={(records ?? []).map((r) => (
          <RecordCard key={r.id} record={r} author={names.get(r.author_id) ?? ''} own={r.author_id === me.id} captain={me.role === 'capitana'} />
        ))} />
      </div>
    </>
  )
}
