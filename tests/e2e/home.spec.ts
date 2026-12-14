import { expect, test } from '@playwright/test'
import { adminClient, createUser, loginMember } from './helpers'

test('Inicio: actividad con puntos, práctica y ajustes de sonido', async ({ page }) => {
  const me = await createUser(`Inicio ${Date.now()}`)
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' }).format(new Date())
  const admin = adminClient()
  const inserted = await Promise.all([
    admin.from('records').insert({ author_id: me.id, kind: 'reto', platform: 'htb', name: 'Análisis de tráfico', category: 'forense', difficulty: 'media', help: 'sola', done_on: today }),
    admin.from('module_progress').insert({ member_id: me.id, module: 'introduction-to-information-security', done_on: today }),
  ])
  expect(inserted.map((r) => r.error)).toEqual([null, null])
  await loginMember(page, me.email)

  const activity = page.locator('section', { has: page.getByRole('heading', { name: 'Mi actividad' }) })
  await expect(activity).toContainText('Análisis de tráfico, Forense')
  await expect(activity).toContainText('+2 puntos')
  await expect(activity).toContainText('Introduction to Information Security')
  await expect(page.getByRole('heading', { name: 'Practicar' })).toBeVisible()
  await expect(page.getByRole('link', { name: /Network Foundations/ })).toHaveAttribute('href', '/camino')
  await expect(page.getByRole('button', { name: /Hachimi/ })).toBeVisible()

  await page.getByRole('button', { name: 'Ajustes' }).click()
  await expect(page.getByRole('button', { name: 'Música: apagada' })).toBeVisible()
  await page.getByRole('button', { name: 'Voz: activada' }).click()
  await page.getByRole('button', { name: 'Sonido: activado' }).click()
  await page.reload()
  await page.getByRole('button', { name: 'Ajustes' }).click()
  await expect(page.getByRole('button', { name: 'Voz: apagada' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Sonido: apagado' })).toBeVisible()
})
