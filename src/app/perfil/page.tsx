import { redirect } from 'next/navigation'
import { requireMember } from '@/lib/session'
import { createClient } from '@/lib/supabase/server'
import { EditForm, type Links } from './edit-form'

/** El perfil vive en /escuadron/<username>; aquí solo se elige el primer username. */
export default async function ProfilePage() {
  const me = await requireMember()
  if (me.username) redirect(`/escuadron/${me.username}`)
  const supabase = await createClient()
  const { data, error } = await supabase.from('profiles').select('htb_url, thm_url, github_url, linkedin_url').eq('id', me.id).single<Links>()
  if (error) throw new Error('No se pudo cargar tu perfil')
  return (
    <>
      <h1>Perfil</h1>
      <section className="panel">
        <h2>Editar perfil</h2>
        <div className="muted">Elige tu username para tener tu página.</div>
        <EditForm me={me} links={data} />
      </section>
    </>
  )
}
