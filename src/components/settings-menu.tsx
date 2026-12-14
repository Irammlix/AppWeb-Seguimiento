import { signOut } from '@/app/login/actions'
import { Icon } from './icon'

/** Botón "Ajustes" con su ventana. Recibe más controles como hijos. */
export function SettingsMenu({ children }: { children?: React.ReactNode }) {
  return (
    <>
      <button type="button" className="settings-button" popoverTarget="ajustes" title="Ajustes">
        <Icon name="settings" /><span>Ajustes</span>
      </button>
      <div id="ajustes" popover="auto">
        <strong>Ajustes</strong>
        {children}
        <form action={signOut}><button className="secondary">Salir</button></form>
      </div>
    </>
  )
}
