import Link from 'next/link'
import { signOut } from '@/app/login/actions'
import { getSession } from '@/lib/session'

export async function Nav() {
  const session = await getSession()
  if (!session) return null
  const ready = session.profile.active && !session.needsMfa
  return (
    <nav>
      {ready && (
        <>
          <Link href="/">Inicio</Link>
          <Link href="/registrar">Registrar</Link>
          <Link href="/registros">Registros</Link>
          <Link href="/equipo">Equipo</Link>
          <Link href="/ctfs">CTFs</Link>
          <Link href="/perfil">Perfil</Link>
          {session.profile.role === 'capitana' && <Link href="/admin">Administración</Link>}
        </>
      )}
      <form action={signOut}><button className="secondary">Salir</button></form>
    </nav>
  )
}
