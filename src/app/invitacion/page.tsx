import { ActionForm } from '@/components/action-form'
import { acceptLink } from './actions'

export default async function InvitePage({ searchParams }: { searchParams: Promise<{ token_hash?: string; type?: string }> }) {
  const { token_hash = '', type = '' } = await searchParams
  return (
    <ActionForm action={acceptLink} className="panel narrow center">
      <h1>Bienvenida al equipo</h1>
      <input type="hidden" name="token_hash" value={token_hash} />
      <input type="hidden" name="type" value={type} />
      <button>{type === 'recovery' ? 'Cambiar mi contraseña' : 'Aceptar invitación'}</button>
    </ActionForm>
  )
}
