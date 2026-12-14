import { expect, test, type Page } from '@playwright/test'
import { createUser, loginCaptain, loginMember } from './helpers'

async function addReto(page: Page, name: string, category = 'web') {
  await page.goto('/registrar')
  await page.getByLabel('Nombre del reto').fill(name)
  await page.getByLabel('Categoría').selectOption(category)
  await page.getByLabel('Plataforma').selectOption('htb')
  await page.getByLabel('Dificultad').selectOption('media')
  await page.getByLabel('Ayuda').selectOption('sola')
  await page.getByLabel('Enlace de evidencia').fill('https://example.com/writeup')
  await page.getByRole('button', { name: 'Guardar' }).click()
}

test('registrar, filtrar, editar, revisar y borrar', async ({ page, browser }) => {
  const bea = await createUser('Bea')
  const captain = await createUser('Cap', 'capitana')
  const name = `Reto ${Date.now()}`
  const other = `Otro ${Date.now()}`
  await loginMember(page, bea.email)

  await addReto(page, name)
  const card = page.getByRole('article').filter({ hasText: name })
  await expect(card).toBeVisible()
  await expect(card.getByRole('link', { name: 'Evidencia' })).toHaveAttribute('rel', 'noopener noreferrer')

  await addReto(page, `  ${name.toUpperCase()} `)
  await expect(page.getByText('Ya registraste este reto.')).toBeVisible()

  await addReto(page, other, 'pwn')
  await expect(page).toHaveURL(/\/registros$/)
  await page.goto(`/registros?integrante=${bea.id}&categoria=pwn&plataforma=htb`)
  await expect(page.getByText(other)).toBeVisible()
  await expect(page.getByText(name)).toHaveCount(0)

  const capPage = await (await browser.newContext()).newPage()
  await loginCaptain(capPage, captain.email)
  await capPage.goto(`/registros?integrante=${bea.id}`)
  const capCard = capPage.getByRole('article').filter({ hasText: name })
  await expect(capCard.getByRole('link', { name: 'Editar' })).toHaveCount(0)
  await expect(capCard.getByRole('button', { name: 'Borrar' })).toHaveCount(0)
  await capCard.getByLabel('Revisión').selectOption('observado')
  await capCard.getByLabel('Comentario').fill('Revisa el enlace')
  await capCard.getByRole('button', { name: 'Guardar revisión' }).click()
  await expect(capCard.getByText('Observado', { exact: true }).first()).toBeVisible()

  await page.goto('/registros')
  await expect(card.getByText('Revisa el enlace')).toBeVisible()
  await card.getByRole('link', { name: 'Editar' }).click()
  await page.getByLabel('Notas').fill('corregido')
  await page.getByRole('button', { name: 'Guardar' }).click()
  await expect(card.getByText('Sin revisar')).toBeVisible()

  page.on('dialog', (dialog) => dialog.accept())
  await card.getByRole('button', { name: 'Borrar' }).click()
  await expect(card).toHaveCount(0)
})

test('los errores de validación se muestran sin perder lo escrito', async ({ page }) => {
  const bea = await createUser('Bea')
  await loginMember(page, bea.email)
  await page.goto('/registrar')
  await page.getByLabel('Nombre del reto').fill('Sin dificultad')
  await page.getByLabel('Enlace de evidencia').fill('https://example.com/w')
  await page.getByRole('button', { name: 'Guardar' }).click()
  await expect(page.getByText('Elige la dificultad')).toBeVisible()
  await expect(page.getByLabel('Nombre del reto')).toHaveValue('Sin dificultad')
})
