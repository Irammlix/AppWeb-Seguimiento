import { expect, test, type Page } from '@playwright/test'
import { adminClient, createUser, loginMember } from './helpers'

const first = 'Introduction to Information Security'
const mark = (page: Page) => page.getByRole('button', { name: 'Marcar como terminado' })

test('elegir ruta, marcar un módulo y verlo completado al volver', async ({ page }) => {
  const me = await createUser(`Camino ${Date.now()}`)
  await loginMember(page, me.email)
  await page.goto('/camino')
  await expect(page.getByText('0 de 20 módulos')).toBeVisible()
  await expect(page.getByText('Todavía no es la tuya')).toBeVisible()
  await page.getByRole('button', { name: 'Elegir como mi ruta' }).click()
  await expect(page.getByText('Esta es tu ruta actual')).toBeVisible()

  await mark(page).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Enlace de evidencia').fill('https://example.com/modulo')
  await dialog.getByRole('button', { name: 'Guardar' }).click()
  await expect(page.getByText('1 de 20 módulos')).toBeVisible()

  await page.reload()
  await page.getByRole('button', { name: `${first}, Completado` }).click()
  await expect(page.getByRole('link', { name: 'Ver evidencia' })).toHaveAttribute('href', 'https://example.com/modulo')

  // Mirar otra ruta no la cambia, y un valor inventado se ignora.
  await page.getByLabel('Ruta que estás mirando').selectOption('soc')
  await expect(page).toHaveURL(/ruta=soc/)
  await expect(page.getByText('Todavía no es la tuya')).toBeVisible()
  await page.goto('/camino?ruta=inventada')
  await expect(page.getByText('1 de 20 módulos')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
})

test('en celular se ven solo los 5 módulos donde vas', async ({ page }) => {
  const me = await createUser(`Celular ${Date.now()}`)
  await loginMember(page, me.email)
  await page.setViewportSize({ width: 390, height: 800 })
  await page.goto('/camino')
  const dots = page.locator('.map li:visible')
  const all = page.getByRole('button', { name: 'Ver toda la ruta' })
  await expect(dots).toHaveCount(5)
  await all.click()
  const whole = page.getByRole('dialog', { name: 'Toda la ruta' })
  await expect(whole.getByRole('listitem')).toHaveCount(20)
  await whole.getByRole('button', { name: 'Cerrar' }).click()
  await expect(dots).toHaveCount(5)

  await page.setViewportSize({ width: 1280, height: 800 })
  await page.reload()
  await expect(dots).toHaveCount(20)
  await expect(all).toBeHidden()
})

test('dos pestañas: no se marca dos veces ni un módulo que no toca', async ({ page, context }) => {
  const me = await createUser(`Pestañas ${Date.now()}`)
  await loginMember(page, me.email)
  await page.goto('/camino')
  const other = await context.newPage()
  await other.goto('/camino')

  const save = async (tab: Page) => tab.getByRole('dialog').getByRole('button', { name: 'Guardar' }).click()
  await mark(other).click()
  await mark(page).click()
  await save(page)
  await expect(page.getByText('1 de 20 módulos')).toBeVisible()
  await save(other)
  await expect(other.getByRole('alert').filter({ hasText: 'Ese módulo ya está marcado.' })).toBeVisible()

  // La otra pestaña abre el segundo módulo y mientras tanto se quita el primero.
  await other.reload()
  await mark(other).click()
  const { error } = await adminClient().from('module_progress').delete().eq('member_id', me.id)
  expect(error).toBeNull()
  await save(other)
  await expect(other.getByRole('alert').filter({ hasText: 'Ese módulo todavía no toca.' })).toBeVisible()
  const { count } = await adminClient().from('module_progress').select('*', { count: 'exact', head: true }).eq('member_id', me.id)
  expect(count).toBe(0)
})
