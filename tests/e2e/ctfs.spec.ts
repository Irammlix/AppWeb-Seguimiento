import { expect, test } from '@playwright/test'
import { adminClient, createUser, loginMember } from './helpers'

test('crear CTF, participantes, resultado y reto; y un simulacro', async ({ page }) => {
  const bea = await createUser(`Bea ${Date.now()}`)
  await loginMember(page, bea.email)
  const name = `CTF ${Date.now()}`
  await page.goto('/ctfs')
  await page.getByRole('button', { name: '+ Registrar CTF' }).click()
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
  const more = page.locator('section', { hasText: 'Nuestros resultados' }).getByText('Ver más')
  if (await more.isVisible()) await more.click()
  await page.locator('.ctf-card', { hasText: name }).last().getByRole('link', { name: 'Ver retos' }).click()
  await expect(page.getByText('Flag 1')).toBeVisible()

  await page.goto('/ctfs')
  await page.getByRole('button', { name: '+ Registrar CTF' }).click()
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

test('las listas muestran 5 y "Ver más"; el calendario muestra todos', async ({ page }) => {
  const eva = await createUser(`Eva ${Date.now()}`)
  const admin = adminClient()
  const stamp = Date.now()
  const rows = [1, 2, 3, 4, 5, 6].map((n) => ({ name: `Lista ${stamp}-${n}`, starts_on: `2025-03-0${n}`, ends_on: `2025-03-0${n}`, format: 'jeopardy' }))
  const { error } = await admin.from('ctfs').insert(rows)
  if (error) throw error
  try {
    await loginMember(page, eva.email)
    await page.goto('/ctfs?mes=2025-03')
    const results = page.locator('section', { has: page.getByRole('heading', { name: 'Nuestros resultados' }) })
    await expect(results.locator('.ctf-card:visible')).toHaveCount(5)
    await results.getByText('Ver más').click()
    expect(await results.locator('.ctf-card:visible').count()).toBeGreaterThanOrEqual(6)
    await expect(page.getByRole('heading', { name: 'Próximos CTFs' })).toBeVisible()
    await expect(page.locator('.calendar .day.played a')).toHaveCount(6)
  } finally {
    await admin.from('ctfs').delete().like('name', `Lista ${stamp}-%`)
  }
})

test('un CTF de varios días muestra su nombre solo el primer día y los paneles se ven sin datos', async ({ page }) => {
  const ana = await createUser(`Ana ${Date.now()}`)
  const admin = adminClient()
  const name = `Largo ${Date.now()}`
  const { error } = await admin.from('ctfs').insert({ name, starts_on: '2025-04-10', ends_on: '2025-04-12', format: 'jeopardy' })
  if (error) throw error
  try {
    await loginMember(page, ana.email)
    await page.goto('/ctfs?mes=2025-04')
    await expect(page.locator('.calendar .day.played')).toHaveCount(3)
    await expect(page.locator('.calendar .day.played a')).toHaveCount(1)
    await expect(page.getByRole('heading', { name: 'Próximos CTFs' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Nuestros resultados' })).toBeVisible()
    await expect(page.getByText('Azul')).toHaveCount(0)
  } finally {
    await admin.from('ctfs').delete().eq('name', name)
  }
})
