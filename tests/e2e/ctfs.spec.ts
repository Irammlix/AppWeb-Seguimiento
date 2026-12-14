import { expect, test } from '@playwright/test'
import { createUser, loginMember } from './helpers'

test('crear CTF, participantes, resultado y reto; y un simulacro', async ({ page }) => {
  const bea = await createUser(`Bea ${Date.now()}`)
  await loginMember(page, bea.email)
  const name = `CTF ${Date.now()}`
  await page.goto('/ctfs')
  const create = page.getByRole('form', { name: 'Nuevo CTF' })
  await create.getByLabel('Nombre del CTF').fill(name)
  await create.getByLabel('Inicio').fill('2026-01-10')
  await create.getByLabel('Fin').fill('2026-01-11')
  await create.getByRole('button', { name: 'Guardar CTF' }).click()
  await expect(page.getByRole('heading', { name })).toBeVisible()

  await page.getByRole('checkbox', { name: bea.name }).check()
  await page.getByRole('button', { name: 'Guardar participantes' }).click()
  await expect(page.getByText('Participantes guardadas.')).toBeVisible()

  await page.getByLabel('Puesto').fill('5')
  await page.getByLabel('Total de equipos').fill('4')
  await page.getByRole('button', { name: 'Guardar CTF' }).click()
  await expect(page.getByText('El puesto supera el total de equipos')).toBeVisible()
  await page.getByLabel('Total de equipos').fill('40')
  await page.getByRole('button', { name: 'Guardar CTF' }).click()
  await expect(page.getByText('CTF guardado.')).toBeVisible()

  await page.getByRole('link', { name: 'Registrar un reto de este CTF' }).click()
  await page.getByLabel('Nombre del reto').fill('Flag 1')
  await page.getByLabel('Dificultad').selectOption('facil')
  await page.getByLabel('Ayuda').selectOption('sola')
  await page.getByLabel('Enlace de evidencia').fill('https://example.com/w')
  await page.getByRole('button', { name: 'Guardar' }).click()
  await page.goto('/ctfs')
  await page.getByRole('link', { name }).click()
  await expect(page.getByText('Flag 1')).toBeVisible()

  await page.goto('/ctfs')
  const again = page.getByRole('form', { name: 'Nuevo CTF' })
  await again.getByLabel('Nombre del CTF').fill(`Simulacro ${Date.now()}`)
  await again.getByLabel('Inicio').fill('2026-02-01')
  await again.getByLabel('Fin').fill('2026-02-01')
  await again.getByLabel('Formato').selectOption('simulacro')
  await again.getByRole('button', { name: 'Guardar CTF' }).click()
  await expect(page.getByText('Indica cuántos retos se plantearon')).toBeVisible()
  await again.getByLabel('Retos planteados').fill('6')
  await again.getByRole('button', { name: 'Guardar CTF' }).click()
  await expect(page.getByRole('heading', { name: /Simulacro/ })).toBeVisible()
})
