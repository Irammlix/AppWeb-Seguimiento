import Link from 'next/link'
import type { Activity } from '@/lib/domain/activity'
import { ago } from '@/lib/domain/guide'

export type Face = { id: string; name: string; username: string | null; hasAvatar: boolean }

const VERBS = {
  mine: { reto: 'Resolviste un reto', avance: 'Avanzaste en tu estudio', modulo: 'Completaste un módulo de HTB' },
  theirs: { reto: 'resolvió un reto', avance: 'avanzó en su estudio', modulo: 'completó un módulo de HTB' },
}

export function Photo({ face, className = 'face small' }: { face: Face; className?: string }) {
  return face.hasAvatar
    // eslint-disable-next-line @next/next/no-img-element -- la foto es privada y pasa por una ruta con sesión
    ? <img className={className} src={`/avatar/${face.id}`} alt="" />
    : <span className={className}>img</span>
}

/** Lista de sucesos con foto, color por tipo, puntos y hace cuánto. Sin `faces` habla en segunda persona. */
export function ActivityFeed({ events, faces, today }: { events: Activity[]; faces?: Map<string, Face>; today: string }) {
  return (
    <ul className="feed">
      {events.map((e) => {
        const face = faces?.get(e.memberId)
        return (
          <li key={e.key} className={e.kind}>
            {face && <Photo face={face} className="face" />}
            <div>
              <div>{face ? <>{face.username ? <Link className="nick" href={`/escuadron/${face.username}`}>{face.name}</Link> : <span className="nick">{face.name}</span>} {VERBS.theirs[e.kind]}</> : VERBS.mine[e.kind]}</div>
              <div className="what">{e.what}</div>
              {e.noEvidence && <span className="no-evidence">sin evidencia</span>}
            </div>
            <div className="prize"><b>{e.prize}</b><span className="muted">{ago(e.done_on, today)}</span></div>
          </li>
        )
      })}
    </ul>
  )
}
