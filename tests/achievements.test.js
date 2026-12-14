import { it, expect, vi } from 'vitest'
import {
  unlock,
  unlockedIds,
  popped,
  scoreAchievements,
  checkScores,
} from '../src/lib/achievements'
import { median, tooSlow } from '../src/lib/ambient'
const memory = (data = {}) => ({
  getItem: (k) => data[k] ?? null,
  setItem: (k, v) => (data[k] = v),
})

it('unlocks each achievement once and announces it', () => {
  const store = memory(),
    heard = vi.fn()
  globalThis.addEventListener?.('lagoon-achievement', heard)
  expect(unlock('dolphin', store)).toBe(true)
  expect(unlock('dolphin', store)).toBe(false)
  expect(unlock('made-up', store)).toBe(false)
  expect([...unlockedIds(store)]).toEqual(['dolphin'])
  for (let i = 0; i < 24; i++) popped(store)
  expect(unlockedIds(store).has('popper')).toBe(false)
  popped(store)
  expect(unlockedIds(store).has('popper')).toBe(true)
  expect(unlockedIds(memory({ 'lagoon-achievements': 'nonsense' })).size).toBe(0)
})
it('works out score achievements from best scores', () => {
  expect(scoreAchievements({ glide: 999 })).toEqual([])
  expect(scoreAchievements({ glide: 1000, pop: 600, shells: 10, bloom: 900 }).sort()).toEqual(
    ['arcade', 'bloom', 'goldfish', 'quickfin'].sort(),
  )
  const store = memory()
  expect(checkScores({ bloom: 500 }, store)).toEqual(['bloom'])
  expect(checkScores({ bloom: 500 }, store)).toEqual([])
})
it('lowers effects only when frames are clearly slow', () => {
  expect(median([5, 1, 3])).toBe(3)
  expect(median([1, 2, 3, 4])).toBe(2.5)
  expect(tooSlow(Array(60).fill(16.7))).toBe(false)
  expect(tooSlow(Array(30).fill(40))).toBe(true)
  expect(tooSlow(Array(5).fill(90))).toBe(false)
})
