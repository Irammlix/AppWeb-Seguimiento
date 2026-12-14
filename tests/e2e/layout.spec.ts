import { expect, test } from '@playwright/test'
import { createUser, loginMember } from './helpers'

test('en el celular el menú es un cajón que se abre y se cierra', async ({ page }) => {
  const user = await createUser('Menu')
  await loginMember(page, user.email)
  await page.setViewportSize({ width: 375, height: 800 })
  const menu = page.getByRole('navigation', { name: 'Menú principal' })
  const open = page.getByRole('button', { name: 'Abrir el menú' })
  await expect(menu).toBeHidden()

  await open.click()
  await expect(menu).toBeVisible()
  await expect(page.locator('main')).toHaveAttribute('inert', '')
  await page.keyboard.press('Escape')
  await expect(menu).toBeHidden()

  await open.click()
  await page.mouse.click(360, 400) // fuera del cajón
  await expect(menu).toBeHidden()

  await open.click()
  await menu.getByRole('link', { name: 'CTFs' }).click()
  await expect(page).toHaveURL(/\/ctfs$/)
  await expect(menu).toBeHidden()
  await expect(page.locator('main')).not.toHaveAttribute('inert', '')

  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
})

test('en computadora la barra se pliega, lo recuerda y "Salir" está en Ajustes', async ({ page }) => {
  const user = await createUser('Barra')
  await loginMember(page, user.email)
  const menu = page.getByRole('navigation', { name: 'Menú principal' })
  const toggle = menu.getByRole('button', { name: 'Mostrar u ocultar el menú' })
  const width = async () => (await menu.boundingBox())!.width

  await toggle.click()
  await expect.poll(width).toBeLessThan(80)
  await page.reload()
  await expect.poll(width).toBeLessThan(80)
  await toggle.click()
  await expect.poll(width).toBeGreaterThan(140)

  await expect(page.getByRole('button', { name: 'Salir' })).toBeHidden()
  await menu.getByRole('button', { name: 'Ajustes' }).click()
  await page.getByRole('button', { name: 'Salir' }).click()
  await expect(page).toHaveURL(/\/login/)
})
