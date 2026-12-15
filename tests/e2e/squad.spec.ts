import { expect, test } from '@playwright/test'
import { adminClient, createUser, loginMember } from './helpers'

test('Escuadrón: orden por puntos, sin desactivadas, y /equipo lleva aquí', async ({ page }) => {
  const admin = adminClient()
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' }).format(new Date())
  const stamp = Date.now().toString(36)
  const people = [['low', 'facil', 1], ['top', 'insana', 3], ['off', 'insana', 5]] as const
  let viewer = ''
  for (const [tag, difficulty, count] of people) {
    const user = await createUser(`${tag} ${stamp}`)
    if (tag === 'low') viewer = user.email
    const rows = Array.from({ length: count }, (_, i) => ({ author_id: user.id, kind: 'reto', platform: 'htb', name: `${tag}-${stamp}-${i}`, category: 'pwn', difficulty, help: 'sola', done_on: today }))
    expect((await admin.from('records').insert(rows)).error).toBeNull()
    expect((await admin.from('profiles').update({ username: `${tag}_${stamp}`, active: tag !== 'off' }).eq('id', user.id)).error).toBeNull()
  }
  await loginMember(page, viewer)
  await page.goto('/equipo')
  await expect(page).toHaveURL(/\/escuadron$/)

  for (const name of ['Meta del equipo', 'Clasificación de la semana', 'Mapa de calor de habilidades', 'Mapa de contribuciones', 'Lo último del equipo']) {
    await expect(page.getByRole('heading', { name: new RegExp(name) })).toBeVisible()
  }
  // Máximo 5 a la vista; el resto está en "Ver más".
  const ranking = page.locator('section', { hasText: 'Clasificación de la semana' })
  await expect(ranking.getByRole('list', { name: 'Clasificación' }).getByRole('listitem')).toHaveCount(Math.min(5, await ranking.locator('li').count()))
  const more = ranking.getByText('Ver más')
  if (await more.count()) await more.click()
  const rows = await ranking.getByRole('listitem').allInnerTexts()
  const at = (tag: string) => rows.findIndex((text) => text.includes(`${tag}_${stamp}`))
  expect(at('top')).toBeGreaterThanOrEqual(0)
  expect(at('top')).toBeLessThan(at('low'))
  expect(rows[at('top')]).toContain('12')
  expect(at('off')).toBe(-1)
  await expect(page.locator('main')).not.toContainText(`off_${stamp}`)
  await expect(ranking.getByRole('link', { name: new RegExp(`top_${stamp}`) })).toHaveAttribute('href', `/escuadron/top_${stamp}`)

  await page.getByRole('button', { name: `top_${stamp}` }).click()
  await expect(page.getByRole('button', { name: `top_${stamp}` })).toHaveAttribute('aria-pressed', 'true')
  await page.setViewportSize({ width: 375, height: 800 })
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
})
