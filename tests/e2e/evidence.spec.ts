import { expect, test, type Page } from '@playwright/test'
import { adminClient, createUser, loginMember } from './helpers'

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhWmHsgAAAABJRU5ErkJggg==', 'base64')
const files = async (memberId: string) => (await adminClient().storage.from('evidence').list(memberId)).data?.length

async function fill(page: Page, name: string, buffer: Buffer) {
  await page.goto('/registrar')
  await page.getByLabel('Nombre del reto').fill(name)
  await page.getByLabel('Dificultad').selectOption('facil')
  await page.getByLabel('Ayuda').selectOption('sola')
  await page.getByLabel('Captura').setInputFiles({ name: 'mi captura (1).png', mimeType: 'image/png', buffer })
}

test('captura privada: guardar, verla, rechazar lo que no es imagen y borrarla con el registro', async ({ page, browser }) => {
  const me = await createUser(`Captura ${Date.now()}`)
  await loginMember(page, me.email)

  await fill(page, 'Falsa', Buffer.from('<svg onload="alert(1)"/>'))
  await page.getByRole('button', { name: 'Guardar' }).click()
  await expect(page.getByText('La captura debe ser PNG, JPG o WebP de hasta 2 MB.')).toBeVisible()
  expect((await adminClient().from('records').select('id').eq('author_id', me.id)).data).toEqual([])
  expect(await files(me.id)).toBe(0)

  await fill(page, 'Con captura', PNG)
  await page.getByRole('button', { name: 'Guardar' }).click()
  await expect(page).toHaveURL(/\/registros$/)
  const card = page.getByRole('article').filter({ hasText: 'Con captura' }).filter({ hasText: me.name })
  const link = card.getByRole('link', { name: 'Ver captura' })
  const url = (await link.getAttribute('href'))!
  const seen = await page.request.get(url)
  expect(seen.status()).toBe(200)
  expect(seen.headers()['content-type']).toMatch(/^image\//)
  expect(seen.headers()['cache-control']).toBe('private, no-store')
  expect(seen.headers()['x-content-type-options']).toBe('nosniff')
  expect((await page.request.get('/evidencia/reto/00000000-0000-0000-0000-000000000000')).status()).toBe(404)
  expect((await page.request.get('/evidencia/otra/cosa')).status()).toBe(404)
  expect(await files(me.id)).toBe(1)

  const anonymous = await (await browser.newContext()).newPage()
  const denied = await anonymous.request.get(url)
  expect(denied.headers()['content-type'] ?? '').not.toMatch(/^image\//)

  // Desactivada: tampoco.
  await adminClient().from('profiles').update({ active: false }).eq('id', me.id)
  expect((await page.request.get(url)).headers()['content-type'] ?? '').not.toMatch(/^image\//)
  await adminClient().from('profiles').update({ active: true }).eq('id', me.id)

  await page.goto('/registros')
  page.on('dialog', (dialog) => dialog.accept())
  await card.getByRole('button', { name: 'Borrar' }).click()
  await expect(card).toHaveCount(0)
  await expect.poll(() => files(me.id)).toBe(0)
})
