'use client'
import { Guide } from './guide'

/** Marco de las pantallas de entrada: el formulario a un lado y Hachimi al otro, sin voz. */
export function AuthFrame({ line, children }: { line: string; children: React.ReactNode }) {
  return (
    <div className="auth">
      <div className="auth-form">{children}</div>
      <div className="auth-guide"><Guide lines={[{ text: line }]} celebrate={false} /></div>
    </div>
  )
}
