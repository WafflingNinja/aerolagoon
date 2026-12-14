// Personal best scores on this device, for guests and members alike.
import { GAME_IDS } from './rules'
const KEY = 'lagoon-games'
export function localBests(storage = globalThis.localStorage) {
  try {
    const raw = JSON.parse(storage?.getItem(KEY) || '{}')
    return Object.fromEntries(
      GAME_IDS.map((g) => [g, Number.isFinite(raw[g]) && raw[g] > 0 ? Math.floor(raw[g]) : 0]),
    )
  } catch {
    return Object.fromEntries(GAME_IDS.map((g) => [g, 0]))
  }
}
// Records a finished round. Returns true when it beats the previous best.
export function recordLocal(game, score, storage = globalThis.localStorage) {
  const bests = localBests(storage)
  if (!GAME_IDS.includes(game) || !(score > bests[game])) return false
  bests[game] = Math.floor(score)
  try {
    storage?.setItem(KEY, JSON.stringify(bests))
  } catch {
    /* storage blocked */
  }
  return true
}
