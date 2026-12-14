import { it, expect } from 'vitest'
import { banEnd, banStatus, BAN_LENGTHS } from '../src/lib/bans'
const now = Date.parse('2026-12-14T12:00:00Z')
it('turns a chosen length into an end time', () => {
  expect(banEnd('3600', '', now)).toBe('2026-12-14T13:00:00.000Z')
  expect(banEnd('604800', '', now)).toBe('2026-12-21T12:00:00.000Z')
  expect(banEnd('permanent', '', now)).toBe(null)
  expect(banEnd('custom', '2026-12-25T10:30:00Z', now)).toBe('2026-12-25T10:30:00.000Z')
  expect(() => banEnd('custom', '', now)).toThrow('Choose when')
  expect(() => banEnd('custom', '2026-12-01T00:00:00Z', now)).toThrow('future')
  expect(BAN_LENGTHS.map(([v]) => v)).toContain('permanent')
})
it('describes the ban to the banned member', () => {
  expect(banStatus(null, now)).toBe(null)
  expect(banStatus({ expires_at: null }, now)).toBe('Your account is banned permanently.')
  expect(banStatus({ expires_at: '2026-12-15T12:00:00Z' }, now)).toMatch(
    /^Your account is suspended until /,
  )
  expect(banStatus({ expires_at: '2026-12-14T11:59:00Z' }, now)).toBe(null)
})
