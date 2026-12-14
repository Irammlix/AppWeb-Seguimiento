import { ActionForm } from '@/components/action-form'
import { signIn } from './actions'

export default function LoginPage() {
  return (
    <ActionForm action={signIn} className="panel narrow center">
      <h1>Centro de entrenamiento</h1>
      <label>Correo<input name="email" type="email" required autoComplete="email" /></label>
      <label>Contraseña<input name="password" type="password" required autoComplete="current-password" /></label>
      <button>Entrar</button>
    </ActionForm>
  )
}
