import { expect, test } from '@playwright/test'
import { createUser, loginMember } from './helpers'

test('usuaria nueva, datos, equipo, especialidad y móvil', async ({ page }) => {
  const other = await createUser(`Otra ${Date.now()}`)
  const me = await createUser(`Yo ${Date.now()}`)
  await page.setViewportSize({ width: 375, height: 800 })
  await loginMember(page, me.email)

  await expect(page.getByText('Sin datos suficientes').first()).toBeVisible()
  await expect(page.getByRole('link', { name: 'Registrar mi primer reto' })).toBeVisible()

  await page.goto('/registrar')
  await page.getByLabel('Nombre del reto').fill('Primer reto')
  await page.getByLabel('Categoría').selectOption('forense')
  await page.getByLabel('Dificultad').selectOption('media')
  await page.getByLabel('Ayuda').selectOption('sola')
  await page.getByLabel('Enlace de evidencia').fill('https://example.com/w')
  await page.getByRole('button', { name: 'Guardar' }).click()
  await expect(page).toHaveURL(/\/registros/)

  await page.goto('/')
  await expect(page.getByTestId('this-month')).toHaveText('1')
  for (const label of ['Autonomía', 'Nivel sin ayuda', 'Categorías sin tocar', 'CTFs', 'Simulacro']) {
    await expect(page.getByTestId('signals').getByText(label, { exact: false }).first()).toBeVisible()
  }
  await expect(page.getByText('Primer reto')).toBeVisible()
  await expect(page.locator('main')).not.toContainText(other.name)

  await page.goto('/perfil')
  await page.getByLabel('Especialidad principal').selectOption('reversing')
  await page.getByRole('button', { name: 'Guardar' }).click()
  await expect(page.getByText('Perfil guardado.')).toBeVisible()
  await page.goto('/equipo')
  await expect(page.getByRole('row', { name: new RegExp(me.name) })).toContainText('Reversing')
  await expect(page.getByText('CTFs este año')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Huecos' })).toBeVisible()

  for (const path of ['/', '/equipo', '/registros', '/registrar', '/ctfs']) {
    await page.goto(path)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow, path).toBeLessThanOrEqual(0)
  }
})
