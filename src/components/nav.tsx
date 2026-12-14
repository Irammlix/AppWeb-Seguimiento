import { NavLink } from './nav-link'
import { signOut } from '@/app/login/actions'
import { getSession } from '@/lib/session'

export async function Nav() {
  const session = await getSession()
  if (!session) return null
  const ready = session.profile.active && !session.needsMfa
  return (
    <nav className="panel">
      {ready && (
        <>
          <NavLink href="/">Inicio</NavLink>
          <NavLink href="/registrar">Registrar</NavLink>
          <NavLink href="/registros">Registros</NavLink>
          <NavLink href="/equipo">Equipo</NavLink>
          <NavLink href="/ctfs">CTFs</NavLink>
          <NavLink href="/perfil">Perfil</NavLink>
          {session.profile.role === 'capitana' && <NavLink href="/admin">Administración</NavLink>}
        </>
      )}
      <form action={signOut}><button className="secondary">Salir</button></form>
    </nav>
  )
}
