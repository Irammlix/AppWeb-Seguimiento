import { ActionForm } from '@/components/action-form'
import { CATEGORIES, LABELS } from '@/lib/domain/constants'
import type { Profile } from '@/lib/session'
import { saveProfile } from './actions'

export const PROFILE_LINKS = [['htb_url', 'Hack The Box'], ['thm_url', 'TryHackMe'], ['github_url', 'GitHub'], ['linkedin_url', 'LinkedIn']] as const
export type Links = Record<(typeof PROFILE_LINKS)[number][0], string | null>

export function EditForm({ me, links }: { me: Profile; links: Links }) {
  const options = [<option key="" value="">—</option>, ...CATEGORIES.map((c) => <option key={c} value={c}>{LABELS.category[c]}</option>)]
  return (
    <ActionForm action={saveProfile} className="grid">
      <label>Foto (PNG, JPG o WebP, máximo 2 MB)<input name="avatar" type="file" accept="image/png,image/jpeg,image/webp" /></label>
      <label>Username<input name="username" pattern="[a-z0-9_]{3,24}" maxLength={24} placeholder="0xnyx" title="De 3 a 24: minúsculas, números o guion bajo" defaultValue={me.username ?? ''} /></label>
      <label>Nombre real (solo lo ve tu equipo)<input name="real_name" maxLength={80} defaultValue={me.real_name ?? ''} /></label>
      <label>Nombre visible<input name="display_name" required maxLength={40} defaultValue={me.display_name} /></label>
      <label>Especialidad principal<select name="primary_specialty" defaultValue={me.primary_specialty ?? ''}>{options}</select></label>
      <label>Especialidad secundaria<select name="secondary_specialty" defaultValue={me.secondary_specialty ?? ''}>{options}</select></label>
      {PROFILE_LINKS.map(([name, label]) => (
        <label key={name}>Enlace de {label} (opcional)<input name={name} type="url" maxLength={2048} placeholder="https://" defaultValue={links[name] ?? ''} /></label>
      ))}
      <button>Guardar</button>
    </ActionForm>
  )
}
