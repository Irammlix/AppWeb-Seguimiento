'use client'
import { useActionState } from 'react'
import { inviteMember, resetLink, type LinkState } from './actions'

function Link({ state }: { state: LinkState }) {
  return (
    <>
      {state.error && <p role="alert" className="error full">{state.error}</p>}
      {state.link && (
        <p className="full">Envíalo por privado, solo a ella. Sirve una vez y vence en 24 horas:<br /><code data-testid="invite-link">{state.link}</code></p>
      )}
    </>
  )
}

export function InviteForm() {
  const [state, action, pending] = useActionState(inviteMember, {})
  return (
    <form action={action} className="row invite">
      <fieldset disabled={pending}>
        <label>Correo<input name="email" type="email" required /></label>
        <label>Nombre visible<input name="display_name" required maxLength={40} /></label>
        <button>Invitar</button>
      </fieldset>
      <Link state={state} />
    </form>
  )
}

export function ResetForm({ member }: { member: string }) {
  const [state, action, pending] = useActionState(resetLink, {})
  return (
    <form action={action}>
      <input type="hidden" name="member" value={member} />
      <button className="secondary" disabled={pending}>Enlace para cambiar contraseña</button>
      <Link state={state} />
    </form>
  )
}
