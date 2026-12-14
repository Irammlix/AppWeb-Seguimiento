import { expect, test } from '@playwright/test'

test('cabeceras de seguridad', async ({ page }) => {
  const errors: string[] = []
  page.on('console', (m) => { if (m.text().includes('Content Security Policy')) errors.push(m.text()) })
  const response = await page.goto('/login')
  const headers = response!.headers()
  const csp = headers['content-security-policy']
  const script = csp.split(';').find((d) => d.trim().startsWith('script-src'))!
  expect(script).toContain("'nonce-")
  expect(script).not.toContain('unsafe-inline')
  expect(csp).toContain("frame-ancestors 'none'")
  expect(headers['x-content-type-options']).toBe('nosniff')
  expect(headers['referrer-policy']).toBe('no-referrer')
  expect(headers['strict-transport-security']).toContain('max-age=')
  expect(headers['x-powered-by']).toBeUndefined()
  expect(errors).toEqual([])
})
