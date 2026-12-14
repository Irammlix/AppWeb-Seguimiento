import { describe, expect, it } from 'vitest'
import { createGrant, isValidGrant } from '@/lib/password-grant'

const now = 1_000_000
const grant = createGrant('ana', 'secreto', now)

describe('permiso para fijar contraseña', () => {
  it('vale para su usuaria durante 15 minutos', () => expect(isValidGrant(grant, 'ana', 'secreto', now + 14 * 60_000)).toBe(true))
  it('vence', () => expect(isValidGrant(grant, 'ana', 'secreto', now + 16 * 60_000)).toBe(false))
  it('no sirve para otra usuaria', () => expect(isValidGrant(grant, 'bea', 'secreto', now)).toBe(false))
  it.each(['', 'x', `ana.9999999999999.${'0'.repeat(64)}`])('rechaza el valor falso %j', (fake) =>
    expect(isValidGrant(fake, 'ana', 'secreto', now)).toBe(false))
})
