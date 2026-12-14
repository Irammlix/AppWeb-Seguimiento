'use client'
import { useRef } from 'react'
import { saveCtf } from '@/app/ctfs/actions'
import { ActionForm } from './action-form'
import { CtfFields, type CtfDefaults } from './ctf-fields'

export function CtfDialog({ label, values, className }: { label: string; values?: CtfDefaults; className?: string }) {
  const dialog = useRef<HTMLDialogElement>(null)
  return (
    <>
      <button type="button" className={className} onClick={() => dialog.current?.showModal()}>{label}</button>
      <dialog ref={dialog} aria-label="Registrar CTF">
        <div className="title">
          <h2>Registrar CTF</h2>
          <button type="button" className="secondary" onClick={() => dialog.current?.close()}>Cerrar</button>
        </div>
        <ActionForm action={saveCtf} label="Nuevo CTF" className="grid"><CtfFields values={values} /></ActionForm>
      </dialog>
    </>
  )
}
