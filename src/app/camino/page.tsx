import { Capped } from '@/components/capped'
import { RouteMap } from '@/components/route-map'
import { ROUTE_IDS, ROUTES, type RouteId } from '@/lib/domain/routes'
import { requireMember } from '@/lib/session'
import { createClient } from '@/lib/supabase/server'

const isRoute = (value: unknown): value is RouteId => ROUTE_IDS.includes(value as RouteId)

export default async function PathPage({ searchParams }: PageProps<'/camino'>) {
  const me = await requireMember()
  const { ruta } = await searchParams
  const route = isRoute(ruta) ? ruta : me.route ?? 'cjca'
  const supabase = await createClient()
  const [progress, team] = await Promise.all([
    supabase.from('module_progress').select('id, module, done_on, evidence_url, capture_path').eq('member_id', me.id),
    supabase.from('profiles').select('id, display_name, username, route, has_avatar').eq('active', true).order('display_name'),
  ])
  if (progress.error || team.error) throw new Error('No se pudo cargar tu camino')
  return (
    <>
      <h1>Mi camino</h1>
      <RouteMap key={route} route={route} mine={me.route} done={progress.data} />
      <section className="panel">
        <h2>La ruta de cada una</h2>
        <ul className="list">
          <Capped title="La ruta de cada una" items={team.data.map((m) => (
            <li key={m.id} className="member">
              {m.has_avatar
                // eslint-disable-next-line @next/next/no-img-element -- la foto es privada y pasa por una ruta con sesión
                ? <img className="face small" src={`/avatar/${m.id}`} alt="" />
                : <span className="face small">img</span>}
              <div>
                <span className="nick">{m.username ?? m.display_name}</span>
                <div className="muted">{isRoute(m.route) ? ROUTES[m.route].name : 'Sin elegir todavía'}</div>
              </div>
            </li>
          ))} />
        </ul>
      </section>
    </>
  )
}
