import { createHmac, randomUUID } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import { expect, type BrowserContext, type Page } from '@playwright/test'

// Nueva en cada ejecución: ninguna contraseña queda escrita en el repositorio.
export const PASSWORD: string = randomUUID()

export function adminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
  if (!['localhost', '127.0.0.1'].includes(new URL(url).hostname)) throw new Error('Las pruebas solo corren contra Supabase local')
  return createClient(url, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } })
}

export async function createUser(name: string, role: 'integrante' | 'capitana' = 'integrante') {
  const admin = adminClient()
  const email = `${randomUUID()}@example.test`
  const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true, user_metadata: { display_name: name } })
  if (error) throw error
  if (role === 'capitana') {
    const { error: roleError } = await admin.from('profiles').update({ role }).eq('id', data.user.id)
    if (roleError) throw roleError
  }
  return { id: data.user.id, email, name }
}

// El navegador de pruebas dibuja sin tarjeta gráfica y el personaje 3D lo frena: solo se carga donde se prueba.
export const withoutGuide = (context: BrowserContext) => context.route('**/guia.vrm', (route) => route.abort())

export async function login(page: Page, email: string, password = PASSWORD) {
  await page.goto('/login')
  await page.getByLabel('Correo').fill(email)
  await page.getByLabel('Contraseña').fill(password)
  await page.getByRole('button', { name: 'Entrar' }).click()
}

export async function loginMember(page: Page, email: string, { guide = false } = {}) {
  if (!guide) await withoutGuide(page.context())
  await login(page, email)
  // En pantallas angostas la barra está cerrada y lo que se ve es el botón que la abre.
  await expect(page.getByRole('navigation', { name: 'Menú principal' }).or(page.getByRole('button', { name: 'Abrir el menú' }))).toBeVisible()
}

function totp(secret: string): string {
  const bits = [...secret.replace(/=+$/, '')].map((c) => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(c).toString(2).padStart(5, '0')).join('')
  const key = Buffer.from((bits.match(/.{8}/g) ?? []).map((b) => parseInt(b, 2)))
  const counter = Buffer.alloc(8)
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)))
  const hash = createHmac('sha1', key).update(counter).digest()
  const offset = hash[hash.length - 1] & 0xf
  return ((hash.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).toString().padStart(6, '0')
}

export async function loginCaptain(page: Page, email: string) {
  await withoutGuide(page.context())
  await login(page, email)
  await page.getByRole('button', { name: 'Activar segundo factor' }).click()
  const secret = await page.getByTestId('totp-secret').innerText()
  await page.getByLabel('Código de 6 dígitos').fill(totp(secret))
  await page.getByRole('button', { name: 'Verificar' }).click()
  // "Salir" ya se ve en /mfa: se espera algo que solo existe con el segundo factor verificado.
  await expect(page.getByRole('link', { name: 'Administración' })).toBeVisible()
}
