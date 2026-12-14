import Link from 'next/link'
import { ActionForm } from '@/components/action-form'
import { CATEGORIES, LABELS } from '@/lib/domain/constants'
import { requireMember } from '@/lib/session'
import { saveProfile } from './actions'

export default async function ProfilePage() {
  const me = await requireMember()
  const options = [<option key="" value="">—</option>, ...CATEGORIES.map((c) => <option key={c} value={c}>{LABELS.category[c]}</option>)]
  return (
    <>
      <h1>Perfil</h1>
      <section className="panel identity">
        {me.has_avatar
          // eslint-disable-next-line @next/next/no-img-element -- la foto es privada y pasa por una ruta con sesión
          ? <img className="avatar" src={`/avatar/${me.id}`} alt="Foto actual" />
          : <span className="avatar empty">tu img</span>}
        <div><strong className="mono">{me.username ?? me.display_name}</strong><div className="muted">{me.real_name ?? 'Sin nombre real'}</div><Link href={`/registros?integrante=${me.id}`}>Mis retos</Link></div>
      </section>
      <ActionForm action={saveProfile} className="panel grid">
      <label>Username<input name="username" pattern="[a-z0-9_]{3,24}" maxLength={24} placeholder="0xnyx" title="De 3 a 24: minúsculas, números o guion bajo" defaultValue={me.username ?? ''} /></label>
      <label>Nombre real (solo lo ve tu equipo)<input name="real_name" maxLength={80} defaultValue={me.real_name ?? ''} /></label>
      <label>Foto (PNG, JPG o WebP, máximo 2 MB)<input name="avatar" type="file" accept="image/png,image/jpeg,image/webp" /></label>
      <label>Nombre visible<input name="display_name" required maxLength={40} defaultValue={me.display_name} /></label>
      <label>Especialidad principal<select name="primary_specialty" defaultValue={me.primary_specialty ?? ''}>{options}</select></label>
      <label>Especialidad secundaria<select name="secondary_specialty" defaultValue={me.secondary_specialty ?? ''}>{options}</select></label>
      <button>Guardar</button>
      </ActionForm>
    </>
  )
}
