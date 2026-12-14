import { ActionForm } from '@/components/action-form'
import { RecordFields } from '@/components/record-fields'
import { requireMember } from '@/lib/session'
import { createClient } from '@/lib/supabase/server'
import { createRecord } from './actions'

export default async function NewRecordPage({ searchParams }: { searchParams: Promise<{ ctf?: string }> }) {
  await requireMember()
  const { ctf } = await searchParams
  const supabase = await createClient()
  const { data: ctfs } = await supabase.from('ctfs').select('id, name').order('starts_on', { ascending: false })
  return (
    <>
      <h1>Nuevo reto</h1>
      <ActionForm action={createRecord} className="panel grid">
        <RecordFields ctfs={ctfs ?? []} values={ctf ? { ctf_id: ctf, platform: 'ctf' } : {}} />
      </ActionForm>
    </>
  )
}
