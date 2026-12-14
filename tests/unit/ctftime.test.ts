import { afterEach, describe, expect, it, vi } from 'vitest'
import { getEvent, getUpcomingEvents } from '@/lib/ctftime'

const event = { id: 5, title: 'Demo CTF', url: 'https://demo.example', ctftime_url: 'https://ctftime.org/event/5/',
  start: '2027-01-02T03:00:00+00:00', finish: '2027-01-03T12:00:00+00:00', format: 'Attack-Defense' }
const reply = (body: unknown, status = 200) => vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(body), { status })))
afterEach(() => vi.unstubAllGlobals())

describe('CTFtime', () => {
  it('traduce los eventos, con fechas de Lima', async () => {
    reply([event])
    expect(await getUpcomingEvents()).toEqual({ ok: true, events: [{ id: 5, name: 'Demo CTF', url: 'https://demo.example', startsOn: '2027-01-01', endsOn: '2027-01-03', format: 'attack_defense' }] })
  })
  it('sustituye un enlace que no es https', async () => {
    reply([{ ...event, url: 'javascript:alert(1)' }])
    const result = await getUpcomingEvents()
    expect(result.ok && result.events[0].url).toBe('https://ctftime.org/event/5/')
  })
  it('ok: false ante error 500', async () => { reply([], 500); expect(await getUpcomingEvents()).toEqual({ ok: false }) })
  it('ok: false ante datos inesperados', async () => { reply({ nope: 1 }); expect(await getUpcomingEvents()).toEqual({ ok: false }) })
  it('ok: false si la red falla o se agota el tiempo', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new DOMException('timeout', 'TimeoutError') }))
    expect(await getUpcomingEvents()).toEqual({ ok: false })
  })
  it('getEvent solo consulta ctftime.org', async () => {
    reply(event)
    expect((await getEvent(5))?.name).toBe('Demo CTF')
    expect(vi.mocked(fetch).mock.calls[0][0]).toBe('https://ctftime.org/api/v1/events/5/')
  })
})
