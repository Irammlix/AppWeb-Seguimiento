import { expect, test } from '@playwright/test'
import { createUser, loginMember } from './helpers'

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhWmHsgAAAABJRU5ErkJggg==', 'base64')

test('username, nombre real, foto y la guía en el inicio', async ({ page }) => {
  const errors: string[] = []
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
  const me = await createUser(`Guia ${Date.now()}`)
  const username = `nyx_${Date.now().toString(36)}`
  await loginMember(page, me.email, { guide: true })

  await page.goto('/perfil')
  await page.getByLabel('Username').fill(username)
  await page.getByLabel('Nombre real').fill('Persona de Prueba')
  await page.getByLabel('Foto').setInputFiles({ name: 'falsa.png', mimeType: 'image/png', buffer: Buffer.from('<svg onload="alert(1)"/>') })
  await page.getByRole('button', { name: 'Guardar' }).click()
  await expect(page.getByText('La foto debe ser PNG, JPG o WebP de hasta 2 MB.')).toBeVisible()

  await page.getByLabel('Foto').setInputFiles({ name: 'yo.png', mimeType: 'image/png', buffer: PNG })
  await page.getByRole('button', { name: 'Guardar' }).click()
  await expect(page.getByText('Perfil guardado.')).toBeVisible()

  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(username)
  await expect(page.getByText('Persona de Prueba')).toBeVisible()
  await expect.poll(() => page.getByRole('img', { name: 'Tu foto' }).evaluate((e: HTMLImageElement) => e.naturalWidth)).toBeGreaterThan(0)
  await expect(page.getByTestId('guide')).toHaveAttribute('data-state', 'listo', { timeout: 45_000 })
  await expect(page.getByText('Registra tu primer reto y empieza tu racha.')).toBeVisible()
  await expect(page.getByTestId('streak')).toHaveText('0')
  expect(errors).toEqual([])
})
