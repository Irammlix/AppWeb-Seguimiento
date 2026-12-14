import { requireMember } from '@/lib/session'

export default async function HomePage() {
  const me = await requireMember()
  return <h1>Hola, {me.display_name}</h1>
}
