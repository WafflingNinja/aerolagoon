import { it, expect } from 'vitest'
import { enough, shownStats, SHOW_AT } from '../src/lib/activity'
it('hides counts below their threshold and never changes a number', () => {
  const stats = { members: 4, threads: 13, posts: 13, online: 0 }
  expect(shownStats(stats)).toEqual([['threads', 13]])
  expect(shownStats({ members: 10, threads: 9, posts: 25, online: 3 })).toEqual([
    ['members', 10],
    ['posts', 25],
    ['online', 3],
  ])
  expect(shownStats(undefined)).toEqual([])
  expect(enough('active', 1)).toBe(false)
  expect(enough('active', SHOW_AT.active)).toBe(true)
  expect(enough('unknown', 1)).toBe(true)
  expect(enough('unknown', 0)).toBe(false)
})
