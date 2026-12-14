'use client'
import { startTransition, useActionState } from 'react'

export type FormState = { error?: string; ok?: string }

/** Formulario que muestra el error o el aviso devuelto por su Server Action. */
export function ActionForm({ action, children, className, label }: {
  action: (state: FormState, data: FormData) => Promise<FormState>
  children: React.ReactNode
  className?: string
  label?: string
}) {
  // Se envía con onSubmit porque React vacía los formularios tras una action y aquí no debe perderse lo escrito.
  const [state, formAction, pending] = useActionState(action, {})
  return (

    <form aria-label={label} className={className} onSubmit={(e) => { e.preventDefault(); const data = new FormData(e.currentTarget); startTransition(() => formAction(data)) }}>
      <fieldset disabled={pending}>{children}</fieldset>
      {state.error && <p role="alert" className="error">{state.error}</p>}
      {state.ok && <p role="status" className="ok">{state.ok}</p>}
    </form>
  )
}
