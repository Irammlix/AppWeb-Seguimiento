import { expect, test } from '@playwright/test'
import { adminClient, createUser, loginMember } from './helpers'

test('perfil: solo la dueña edita, enlaces https, 5 retos y ruta completa en ventana', async ({ page }) => {
  const admin = adminClient()
  const stamp = Date.now().toString(36)
  const other = await createUser(`Otra ${stamp}`)
  const me = await createUser(`Yo ${stamp}`)
  expect((await admin.from('profiles').update({ username: `otra_${stamp}` }).eq('id', other.id)).error).toBeNull()
  expect((await admin.from('profiles').update({ username: `yo_${stamp}` }).eq('id', me.id)).error).toBeNull()
  const rows = Array.from({ length: 6 }, (_, i) => ({ author_id: me.id, kind: 'reto', platform: 'htb', name: `reto-${stamp}-${i}`, category: 'web', difficulty: 'facil', help: 'sola', done_on: '2026-01-05' }))
  expect((await admin.from('records').insert(rows)).error).toBeNull()

  await loginMember(page, me.email)
  await page.goto('/perfil')
  await expect(page).toHaveURL(new RegExp(`/escuadron/yo_${stamp}$`))
  for (const name of ['Habilidades', /Ruta de Hack The Box/, 'Mapa de contribuciones', 'Mis retos']) {
    await expect(page.getByRole('heading', { name })).toBeVisible()
  }
  await expect(page.getByText(`reto-${stamp}-`)).toHaveCount(5)
  await page.getByText('Ver más').click()
  const all = page.getByRole('dialog', { name: 'Mis retos' })
  await expect(all.getByText(`reto-${stamp}-`)).toHaveCount(6)
  await all.getByRole('button', { name: 'Cerrar' }).click()

  await page.getByRole('button', { name: 'Ver toda la ruta' }).click()
  await expect(page.getByRole('dialog').getByRole('listitem')).toHaveCount(20)
  await page.getByRole('button', { name: 'Cerrar' }).click()

  await page.getByRole('button', { name: 'Editar perfil' }).click()
  const github = page.getByLabel('Enlace de GitHub')
  await github.fill('http://github.com/x')
  await page.getByRole('button', { name: 'Guardar' }).click()
  await expect(page.getByText('Los enlaces deben empezar con https://')).toBeVisible()
  await github.fill('https://github.com/x')
  await page.getByRole('button', { name: 'Guardar' }).click()
  await expect(page.getByText('Perfil guardado.')).toBeVisible()
  await expect(page.getByRole('link', { name: 'GitHub' })).toHaveAttribute('href', 'https://github.com/x')

  await page.goto(`/escuadron/otra_${stamp}`)
  await expect(page.getByRole('heading', { name: 'Sus retos' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Editar perfil' })).toHaveCount(0)

  for (const bad of ['NOPE', 'ab', `nadie_${stamp}`]) {
    expect((await page.goto(`/escuadron/${bad}`))!.status(), bad).toBe(404)
  }
  await page.setViewportSize({ width: 375, height: 800 })
  await page.goto(`/escuadron/yo_${stamp}`)
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
})
