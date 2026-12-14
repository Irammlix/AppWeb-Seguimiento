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

test('en pantalla chica la ruta empieza recortada', async ({ page }) => {
  const me = await createUser(`Corta ${Date.now()}`)
  await page.setViewportSize({ width: 375, height: 700 })
  await loginMember(page, me.email)
  await page.goto('/camino')
  const points = page.locator('ol.map li:visible')
  await expect(points).toHaveCount(5)
  await page.getByRole('button', { name: 'Ver toda la ruta (20 módulos)' }).click()
  await expect(points).toHaveCount(20)
  await page.getByRole('button', { name: 'Ver menos' }).click()
  await expect(points).toHaveCount(5)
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
