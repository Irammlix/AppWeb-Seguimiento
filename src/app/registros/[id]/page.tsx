import { notFound } from 'next/navigation'
import { z } from 'zod'
import { updateRecord } from '@/app/registrar/actions'
import { ActionForm } from '@/components/action-form'
import { RecordFields } from '@/components/record-fields'
import { requireMember } from '@/lib/session'
import { createClient } from '@/lib/supabase/server'

export default async function EditRecordPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireMember()
  const { id } = await params
  if (!z.uuid().safeParse(id).success) notFound()
  const supabase = await createClient()
  const [{ data: record }, { data: ctfs }] = await Promise.all([
    supabase.from('records').select('*').eq('id', id).eq('author_id', me.id).maybeSingle(),
    supabase.from('ctfs').select('id, name').order('starts_on', { ascending: false }),
  ])
  if (!record) notFound()
  return (
    <>
      <h1>Editar reto</h1>
      <ActionForm action={updateRecord} className="panel grid">
        <input type="hidden" name="id" value={record.id} />
        <RecordFields ctfs={ctfs ?? []} values={record} />
      </ActionForm>
    </>
  )
}
