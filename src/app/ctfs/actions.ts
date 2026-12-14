'use server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import type { FormState } from '@/components/action-form'
import { getEvent } from '@/lib/ctftime'
import { ctfSchema } from '@/lib/domain/schemas'
import { requireCaptain, requireMember } from '@/lib/session'
import { createClient } from '@/lib/supabase/server'

export async function saveCtf(_: FormState, data: FormData): Promise<FormState> {
  await requireMember()
  const parsed = ctfSchema.safeParse(Object.fromEntries(data))
  if (!parsed.success) return { error: parsed.error.issues[0].message }
  const c = parsed.data
  const row = {
    ...c, url: c.url ?? null, place: c.place ?? null, total_teams: c.total_teams ?? null,
    points: c.points ?? null, planned_challenges: c.planned_challenges ?? null,
  }
  const supabase = await createClient()
  const id = z.uuid().safeParse(data.get('id'))
  if (id.success) {
    const { data: updated, error } = await supabase.from('ctfs').update(row).eq('id', id.data).select('id')
    if (error || !updated.length) return { error: 'No se pudo guardar el CTF.' }
    revalidatePath('/', 'layout')
    return { ok: 'CTF guardado.' }
  }
  const { data: created, error } = await supabase.from('ctfs').insert(row).select('id').single()
  if (error) return { error: 'No se pudo guardar el CTF.' }
  revalidatePath('/', 'layout')
  redirect(`/ctfs/${created.id}`)
}

export async function addFromCtftime(data: FormData) {
  await requireMember()
  // Del formulario solo se toma el id; el resto se vuelve a pedir a CTFtime.
  const event = await getEvent(z.coerce.number().int().positive().parse(data.get('event')))
  if (!event) throw new Error('CTFtime no respondió')
  const supabase = await createClient()
  const { error } = await supabase.from('ctfs').insert({
    ctftime_id: event.id, name: event.name, url: event.url, starts_on: event.startsOn, ends_on: event.endsOn, format: event.format,
  })
  if (error && error.code !== '23505') throw new Error('No se pudo añadir el CTF')
  revalidatePath('/ctfs')
}

export async function setParticipants(_: FormState, data: FormData): Promise<FormState> {
  await requireMember()
  const parsed = z.object({ ctf: z.uuid(), members: z.array(z.uuid()) })
    .safeParse({ ctf: data.get('ctf'), members: data.getAll('member') })
  if (!parsed.success) return { error: 'Datos no válidos.' }
  const { ctf, members } = parsed.data
  const supabase = await createClient()
  const { data: current } = await supabase.from('ctf_participants').select('member_id').eq('ctf_id', ctf)
  const before = current?.map((p) => p.member_id) ?? []
  const added = members.filter((m) => !before.includes(m))
  const removed = before.filter((m) => !members.includes(m))
  const results = await Promise.all([
    added.length ? supabase.from('ctf_participants').insert(added.map((member_id) => ({ ctf_id: ctf, member_id }))) : null,
    removed.length ? supabase.from('ctf_participants').delete().eq('ctf_id', ctf).in('member_id', removed) : null,
  ])
  if (results.some((r) => r?.error)) return { error: 'No se pudieron guardar.' }
  revalidatePath('/', 'layout')
  return { ok: 'Participantes guardadas.' }
}

export async function deleteCtf(_: FormState, data: FormData): Promise<FormState> {
  await requireCaptain()
  const supabase = await createClient()
  const { error } = await supabase.from('ctfs').delete().eq('id', z.uuid().parse(data.get('id')))
  if (error) return { error: error.code === '23503' ? 'No se puede borrar: tiene retos registrados.' : 'No se pudo borrar.' }
  revalidatePath('/', 'layout')
  redirect('/ctfs')
}
