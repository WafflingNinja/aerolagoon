import { it, expect } from 'vitest'
import { newGlide, stepGlide, DOLPHIN_X } from '../src/games/glide'
import { newPop, stepPop, tapPop, ROUND, multiplier } from '../src/games/pop'
import { newShells, flip, settle, finished, shellScore, SHELL_ICONS } from '../src/games/shells'
import { dailyBloom, press, solved, bloomScore, N } from '../src/games/bloom'
import { seeded, dayNumber, shuffle } from '../src/games/random'
import { maxScore, plausible, GAME_IDS } from '../src/games/rules'
import { localBests, recordLocal } from '../src/games/scores'

const memory = (data = {}) => ({
  getItem: (k) => data[k] ?? null,
  setItem: (k, v) => (data[k] = v),
})

it('gives the same numbers for the same seed', () => {
  const a = seeded(42),
    b = seeded(42)
  expect([a(), a(), a()]).toEqual([b(), b(), b()])
  expect(shuffle([1, 2, 3, 4, 5], seeded(1)).sort()).toEqual([1, 2, 3, 4, 5])
  expect(dayNumber(new Date('2026-12-14T23:59:00Z'))).toBe(20261214)
})

// A perfect Lagoon Glide player that never dies and catches every bubble it can reach must stay
// under the limit the database enforces, at every moment of a long run.
it('keeps the best possible Glide score within the server limit', () => {
  for (const seed of [1, 2, 3, 99, 2026]) {
    const s = newGlide(seed)
    for (let i = 0; i < 60 * 180; i++) {
      s.lives = 99
      const target = s.items.filter((it) => it.kind !== 'jelly' && it.x > DOLPHIN_X - 10)[0]
      stepGlide(s, 1 / 60, { target: target ? target.y : null })
      if (s.t >= 1) expect(s.score).toBeLessThanOrEqual(maxScore('glide', s.t * 1000))
    }
    expect(s.caught).toBeGreaterThan(100)
  }
})
it('ends Glide when the dolphin runs out of lives', () => {
  const s = newGlide(7)
  let events = []
  for (let i = 0; i < 60 * 300 && !s.over; i++) events = events.concat(stepGlide(s, 1 / 60, {}))
  expect(s.over).toBe(true)
  expect(events.filter((e) => e === 'hit')).toHaveLength(3)
  expect(stepGlide(s, 1, {})).toEqual([])
})

it('scores Pop Rush with combos and urchin penalties, within the server limit', () => {
  const s = newPop(5)
  while (!s.over) {
    stepPop(s, 1 / 60)
    for (const it of [...s.items]) if (it.kind !== 'urchin') tapPop(s, it.x, it.y)
  }
  expect(s.t).toBe(ROUND)
  expect(s.score).toBeGreaterThan(500)
  expect(s.score).toBeLessThanOrEqual(maxScore('pop', ROUND * 1000))
  expect(multiplier(1)).toBe(1)
  expect(multiplier(6)).toBe(2)
  expect(multiplier(100)).toBe(4)
  const t = newPop(1)
  t.items.push({ kind: 'urchin', x: 50, y: 50, r: 20 })
  t.score = 10
  expect(tapPop(t, 52, 48)).toBe('ouch')
  expect(t.score).toBe(0)
  expect(tapPop(t, 300, 300)).toBe(null)
})

it('plays Shell Match pairs and scores by moves and time', () => {
  let s = newShells(seeded(3))
  expect(s.cards).toHaveLength(16)
  const first = s.cards[0],
    twin = s.cards.find((c) => c.icon === first.icon && c.id !== first.id),
    other = s.cards.find((c) => c.icon !== first.icon)
  s = flip(s, first.id)
  s = flip(s, other.id)
  expect(s.moves).toBe(1)
  expect(flip(s, twin.id)).toBe(s) // two cards showing: wait
  s = settle(s)
  expect(s.cards.filter((c) => c.open)).toHaveLength(0)
  s = flip(flip(s, first.id), twin.id)
  expect(s.pairs).toBe(1)
  expect(flip(s, first.id)).toBe(s) // matched cards stay put
  for (const icon of SHELL_ICONS) {
    const [a, b] = s.cards.filter((c) => c.icon === icon && !c.done)
    if (a) s = flip(flip(s, a.id), b.id)
  }
  expect(finished(s)).toBe(true)
  expect(shellScore(8, 5)).toBe(985)
  expect(shellScore(200, 999)).toBe(50)
})

// Solves lights-out over GF(2) to prove that every daily puzzle can be solved.
function solvable(grid) {
  const n = N * N,
    rows = Array.from({ length: n }, (_, i) => {
      const row = Array(n + 1).fill(0)
      for (let j = 0; j < n; j++) row[j] = press(Array(n).fill(false), j)[i] ? 1 : 0
      row[n] = grid[i] ? 0 : 1
      return row
    })
  let r = 0
  for (let c = 0; c < n && r < n; c++) {
    const p = rows.findIndex((row, i) => i >= r && row[c])
    if (p < 0) continue
    ;[rows[r], rows[p]] = [rows[p], rows[r]]
    for (let i = 0; i < n; i++)
      if (i !== r && rows[i][c]) rows[i] = rows[i].map((v, k) => v ^ rows[r][k])
    r++
  }
  return rows.every((row) => row.slice(0, n).some(Boolean) || !row[n])
}
it('makes one solvable Daily Bloom puzzle per day', () => {
  expect(dailyBloom(20261214)).toEqual(dailyBloom(20261214))
  expect(dailyBloom(20261214).grid).not.toEqual(dailyBloom(20261215).grid)
  for (let day = 20260101; day < 20260131; day++) {
    const p = dailyBloom(day)
    expect(solved(p.grid)).toBe(false)
    expect(solvable(p.grid)).toBe(true)
  }
  expect(press(press(dailyBloom(1).grid, 7), 7)).toEqual(dailyBloom(1).grid)
  expect(bloomScore(5, 9)).toBe(1000)
  expect(bloomScore(12, 9)).toBe(880)
  expect(bloomScore(100, 9)).toBe(100)
})

it('matches the score limits in the database', () => {
  expect(plausible('glide', 90, 1000)).toBe(true)
  expect(plausible('glide', 91, 1000)).toBe(false)
  expect(plausible('glide', 0, 999)).toBe(false)
  expect(plausible('pop', 4000, 30000)).toBe(true)
  expect(plausible('pop', 100, 10000)).toBe(false)
  expect(plausible('shells', 1001, 60000)).toBe(false)
  expect(plausible('bloom', 1.5, 60000)).toBe(false)
  expect(plausible('chess', 1, 60000)).toBe(false)
  expect(GAME_IDS).toEqual(['glide', 'pop', 'shells', 'bloom'])
})

it('keeps personal bests on this device', () => {
  const store = memory()
  expect(recordLocal('pop', 300, store)).toBe(true)
  expect(recordLocal('pop', 200, store)).toBe(false)
  expect(recordLocal('chess', 900, store)).toBe(false)
  expect(localBests(store)).toEqual({ glide: 0, pop: 300, shells: 0, bloom: 0 })
  expect(localBests(memory({ 'lagoon-games': '{"pop":"<b>","glide":-5}' })).pop).toBe(0)
})
