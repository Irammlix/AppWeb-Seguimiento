import Link from 'next/link'
import { signOut } from '@/app/login/actions'
import { getSession } from '@/lib/session'
import { NavLink } from './nav-link'

export async function Nav() {
  const session = await getSession()
  if (!session) return null
  const ready = session.profile.active && !session.needsMfa
  return (
    <nav className="panel">
      <div className="brand">CTF · equipo</div>
      {ready && (
        <>
          <Link className="button" href="/registrar">+ Nuevo reto</Link>
          <NavLink href="/">Inicio</NavLink>
          <NavLink href={`/registros?integrante=${session.profile.id}`}>Mis retos</NavLink>
          <span className="soon">Mi camino <small>pronto</small></span>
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
