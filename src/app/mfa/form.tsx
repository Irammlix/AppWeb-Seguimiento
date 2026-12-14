'use client'
import { useActionState } from 'react'
import { mfaStep } from './actions'

export function MfaForm({ enrolled }: { enrolled: boolean }) {
  const [state, action, pending] = useActionState(mfaStep, {})
  if (!enrolled && !state.factorId) {
    return (
      <form action={action}>
        <p>Como capitana necesitas un segundo factor (una app como Google Authenticator o Aegis).</p>
        <button disabled={pending}>Activar segundo factor</button>
        {state.error && <p role="alert" className="error">{state.error}</p>}
      </form>
    )
  }
  return (
    <form action={action}>
      <fieldset disabled={pending}>
        {state.qr && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={state.qr} alt="Código QR del segundo factor" width={200} height={200} />
            <p>Clave manual: <code data-testid="totp-secret">{state.secret}</code></p>
          </>
        )}
        <label>Código de 6 dígitos<input name="code" inputMode="numeric" pattern="[0-9]{6}" required autoComplete="one-time-code" /></label>
        <button>Verificar</button>
      </fieldset>
      {state.error && <p role="alert" className="error">{state.error}</p>}
    </form>
  )
}
