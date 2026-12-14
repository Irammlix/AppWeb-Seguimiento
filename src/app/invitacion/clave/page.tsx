import { ActionForm } from '@/components/action-form'
import { setPassword } from '../actions'

export default function PasswordPage() {
  return (
    <ActionForm action={setPassword} className="narrow">
      <h1>Elige tu contraseña</h1>
      <label>Nueva contraseña<input name="password" type="password" minLength={12} required autoComplete="new-password" /></label>
      <button>Guardar contraseña</button>
    </ActionForm>
  )
}
