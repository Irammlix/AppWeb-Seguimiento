import { expect, test } from '@playwright/test'
import { createUser, loginCaptain, loginMember, login, PASSWORD, withoutGuide } from './helpers'

test('sin sesión lleva a /login', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveURL(/\/login/)
})

test('datos malos dan un mensaje genérico', async ({ page }) => {
  const member = await createUser('Bea')
  for (const email of [member.email, 'nadie@example.test']) {
    await login(page, email, 'incorrecta-incorrecta')
    await expect(page.getByText('Correo o contraseña incorrectos.')).toBeVisible()
  }
})

test('integrante no ve administración', async ({ page }) => {
  const member = await createUser('Bea')
  await loginMember(page, member.email)
  await page.goto('/admin')
  await expect(page.getByText('could not be found')).toBeVisible()
})

test('invitación completa, enlace de un solo uso y desactivación', async ({ page, browser }) => {
  const captain = await createUser('Cap', 'capitana')
  await loginCaptain(page, captain.email)
  await page.goto('/admin')
  const email = `inv-${Date.now()}@example.test`
  const name = `Invitada ${Date.now()}`
  await page.getByLabel('Correo').fill(email)
  await page.getByLabel('Nombre visible').fill(name)
  await page.getByRole('button', { name: 'Invitar' }).click()
  const link = await page.getByTestId('invite-link').innerText()

  const guest = await (await browser.newContext()).newPage()
  await withoutGuide(guest.context())
  await guest.goto(link)
  await guest.getByRole('button', { name: 'Aceptar invitación' }).click()
  await guest.getByLabel('Nueva contraseña').fill(PASSWORD)
  await guest.getByRole('button', { name: 'Guardar contraseña' }).click()
  await expect(guest.getByRole('navigation', { name: 'Menú principal' })).toBeVisible()

  const second = await (await browser.newContext()).newPage()
  await withoutGuide(second.context())
  await second.goto(link)
  await second.getByRole('button', { name: 'Aceptar invitación' }).click()
  await expect(second.getByText('El enlace ya se usó o venció. Pide uno nuevo a tu capitana.')).toBeVisible()

  await page.reload()
  let list = page.getByRole('list', { name: 'Integrantes' })
  const seeAll = page.getByRole('button', { name: 'Ver todas' })
  if (await seeAll.count()) {
    await seeAll.click()
    list = page.getByRole('dialog', { name: 'Todas las integrantes' })
    await list.getByLabel('Buscar integrante').fill(name)
  }
  const row = list.getByRole('listitem').filter({ hasText: name })
  await row.getByRole('button', { name: 'Desactivar' }).click()
  await expect(row.getByRole('button', { name: 'Reactivar' })).toBeVisible()
  await guest.reload()
  await expect(guest.getByText('Tu cuenta está desactivada.')).toBeVisible()
})

test('una sesión normal no puede cambiar la contraseña sin enlace', async ({ page }) => {
  const member = await createUser('Bea')
  await loginMember(page, member.email)
  await page.goto('/invitacion/clave')
  await expect(page.getByText('Para cambiar tu contraseña, pide un enlace a tu capitana.')).toBeVisible()
  await expect(page.getByLabel('Nueva contraseña')).toHaveCount(0)
})

test('en el ingreso Hachimi aparece y avisa cuando los datos fallan', async ({ page }) => {
  test.slow() // dibujar en 3D sin tarjeta gráfica es lento
  await page.goto('/login')
  await expect(page.getByTestId('guide')).toHaveAttribute('data-state', 'listo')
  await login(page, 'nadie@example.test', 'incorrecta-incorrecta')
  await expect(page.getByRole('button', { name: /No me cuadran esos datos/ })).toBeVisible()
})

test('los tokens de sesión no se pueden leer desde JavaScript', async ({ page, context }) => {
  const member = await createUser('Bea')
  await loginMember(page, member.email)
  const session = (await context.cookies()).filter((c) => c.name.startsWith('sb-'))
  expect(session.length).toBeGreaterThan(0)
  expect(session.filter((c) => !c.httpOnly)).toEqual([])
  expect(await page.evaluate(() => document.cookie)).not.toContain('sb-')
})
