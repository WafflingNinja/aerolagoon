// Daily Bloom: a 5 by 5 "lights out" puzzle with lilies. Pressing a lily flips it and its four
// neighbours between bud and bloom. Each UTC day has one puzzle, the same for everyone. It is made
// by pressing random lilies on a pond in full bloom, so it can always be solved.
import { seeded, clamp } from './random'
export const N = 5
export function press(grid, i) {
  const next = [...grid],
    row = Math.floor(i / N),
    col = i % N
  for (const [r, c] of [
    [row, col],
    [row - 1, col],
    [row + 1, col],
    [row, col - 1],
    [row, col + 1],
  ])
    if (r >= 0 && r < N && c >= 0 && c < N) next[r * N + c] = !next[r * N + c]
  return next
}
export const solved = (grid) => grid.every(Boolean)
export function dailyBloom(day) {
  const random = seeded(day * 7919 + 17),
    count = 7 + Math.floor(random() * 4),
    cells = new Set()
  while (cells.size < count) cells.add(Math.floor(random() * N * N))
  let grid = Array(N * N).fill(true)
  for (const i of cells) grid = press(grid, i)
  let par = count
  // Some sets of presses cancel out. Make sure there is something to solve.
  for (let i = 0; solved(grid); i++) {
    if (!cells.has(i)) {
      grid = press(grid, i)
      par += 1
    }
  }
  return { grid, par, day }
}
export const bloomScore = (moves, par) => clamp(1000 - Math.max(0, moves - par) * 40, 100, 1000)
