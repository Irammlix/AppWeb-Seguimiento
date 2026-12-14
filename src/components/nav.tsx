import { getSession } from '@/lib/session'
import { Icon } from './icon'
import { NavLink } from './nav-link'
import { SettingsMenu } from './settings-menu'
import { Sidebar } from './sidebar'
import { AudioSettings } from './voice'

export async function Nav() {
  const session = await getSession()
  if (!session) return null
  const me = session.profile
  const ready = me.active && !session.needsMfa
  return (
    <Sidebar>
      {ready && (
        <>
          <NavLink href="/perfil" className="yo" title="Abrir mi perfil">
            {me.has_avatar
              // eslint-disable-next-line @next/next/no-img-element -- la foto es privada y pasa por una ruta con sesión
              ? <img className="face" src={`/avatar/${me.id}`} alt="" />
              : <span className="face">tu img</span>}
            <span className="nick">{me.username ?? me.display_name}</span>
          </NavLink>
          <NavLink href="/" className="item" title="Inicio"><Icon name="home" /><span>Inicio</span></NavLink>
          <NavLink href="/camino" className="item" title="Mi camino"><Icon name="path" /><span>Mi camino</span></NavLink>
          <NavLink href="/equipo" className="item" title="Escuadrón"><Icon name="squad" /><span>Escuadrón</span></NavLink>
          <NavLink href="/ctfs" className="item" title="CTFs"><Icon name="flag" /><span>CTFs</span></NavLink>
          <NavLink href={`/registros?integrante=${me.id}`} className="item" title="Mis retos"><Icon name="list" /><span>Mis retos</span></NavLink>
          <NavLink href="/registrar" className="button new" title="Nuevo reto"><Icon name="plus" /><span>Nuevo reto</span></NavLink>
          {me.role === 'capitana' && <NavLink href="/admin" className="item" title="Administración"><Icon name="shield" /><span>Administración</span></NavLink>}
        </>
      )}
      <SettingsMenu><AudioSettings /></SettingsMenu>
    </Sidebar>
  )
}
