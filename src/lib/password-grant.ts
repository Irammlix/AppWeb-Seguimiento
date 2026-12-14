import { createHmac, timingSafeEqual } from 'node:crypto'

const LIFETIME_MS = 15 * 60_000
const sign = (payload: string, key: string) => createHmac('sha256', key).update(`password-grant:${payload}`).digest('hex')

/** Permiso firmado para fijar contraseña justo después de canjear un enlace. */
export function createGrant(userId: string, key: string, now = Date.now()): string {
  const payload = `${userId}.${now + LIFETIME_MS}`
  return `${payload}.${sign(payload, key)}`
}

export function isValidGrant(value: string | undefined, userId: string, key: string, now = Date.now()): boolean {
  const [id, expires, mac] = (value ?? '').split('.')
  if (id !== userId || !expires || !mac || Number(expires) < now) return false
  const expected = sign(`${id}.${expires}`, key)
  return mac.length === expected.length && timingSafeEqual(Buffer.from(mac), Buffer.from(expected))
}
