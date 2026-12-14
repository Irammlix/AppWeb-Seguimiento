'use client'
import { useActionState } from 'react'

export type FormState = { error?: string; ok?: string }

/** Formulario que muestra el error o el aviso devuelto por su Server Action. */
export function ActionForm({ action, children, className }: {
  action: (state: FormState, data: FormData) => Promise<FormState>
  children: React.ReactNode
  className?: string
}) {
  const [state, formAction, pending] = useActionState(action, {})
  return (
    <form action={formAction} className={className}>
      <fieldset disabled={pending}>{children}</fieldset>
      {state.error && <p role="alert" className="error">{state.error}</p>}
      {state.ok && <p role="status" className="ok">{state.ok}</p>}
    </form>
  )
}
