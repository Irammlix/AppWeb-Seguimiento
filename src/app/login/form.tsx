'use client'
import { useState } from 'react'
import { ActionForm } from '@/components/action-form'
import { AuthFrame } from '@/components/auth-frame'
import { signIn } from './actions'

export function LoginForm() {
  const [failed, setFailed] = useState(false)
  return (
    <AuthFrame line={failed ? 'No me cuadran esos datos. Revísalos e inténtalo otra vez.' : 'Hola. Entra y seguimos donde lo dejaste.'}>
      <ActionForm action={signIn} onError={(error) => setFailed(Boolean(error))}>
        <h1>Centro de entrenamiento</h1>
        <label>Correo<input name="email" type="email" required autoComplete="email" /></label>
        <label>Contraseña<input name="password" type="password" required autoComplete="current-password" /></label>
        <button>Entrar</button>
      </ActionForm>
    </AuthFrame>
  )
}
