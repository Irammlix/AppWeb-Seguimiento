import { ActionForm } from '@/components/action-form'
import { CATEGORIES, LABELS } from '@/lib/domain/constants'
import { requireMember } from '@/lib/session'
import { saveProfile } from './actions'

export default async function ProfilePage() {
  const me = await requireMember()
  const options = [<option key="" value="">—</option>, ...CATEGORIES.map((c) => <option key={c} value={c}>{LABELS.category[c]}</option>)]
  return (
    <ActionForm action={saveProfile} className="narrow">
      <h1>Perfil</h1>
      <label>Username<input name="username" pattern="[a-z0-9_]{3,24}" maxLength={24} placeholder="0xnyx" title="De 3 a 24: minúsculas, números o guion bajo" defaultValue={me.username ?? ''} /></label>
      <label>Nombre real (solo lo ve tu equipo)<input name="real_name" maxLength={80} defaultValue={me.real_name ?? ''} /></label>
      <label>Foto (PNG, JPG o WebP, máximo 2 MB)<input name="avatar" type="file" accept="image/png,image/jpeg,image/webp" /></label>
      <label>Nombre visible<input name="display_name" required maxLength={40} defaultValue={me.display_name} /></label>
      <label>Especialidad principal<select name="primary_specialty" defaultValue={me.primary_specialty ?? ''}>{options}</select></label>
      <label>Especialidad secundaria<select name="secondary_specialty" defaultValue={me.secondary_specialty ?? ''}>{options}</select></label>
      <button>Guardar</button>
    </ActionForm>
  )
}
