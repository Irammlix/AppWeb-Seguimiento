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
      <label>Nombre visible<input name="display_name" required maxLength={40} defaultValue={me.display_name} /></label>
      <label>Especialidad principal<select name="primary_specialty" defaultValue={me.primary_specialty ?? ''}>{options}</select></label>
      <label>Especialidad secundaria<select name="secondary_specialty" defaultValue={me.secondary_specialty ?? ''}>{options}</select></label>
      <button>Guardar</button>
    </ActionForm>
  )
}
