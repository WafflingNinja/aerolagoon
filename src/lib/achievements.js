// Achievements. Some come from small secrets around the site and are kept on this device only;
// the score achievements can also be worked out from a member's saved best scores, so a
// profile shows them as badges from data the database has already checked.

export const ACHIEVEMENTS = [
  {
    id: 'popper',
    name: 'Bubble popper',
    text: 'Pop 25 of the bubbles floating behind the page.',
    icon: 'drop',
  },
  {
    id: 'explorer',
    name: 'Explorer',
    text: 'Find the secret code. Arrow keys may help.',
    icon: 'globe',
  },
  {
    id: 'dolphin',
    name: 'Dolphin friend',
    text: 'Say hello to the dolphin on the home page five times.',
    icon: 'dolphin',
  },
  {
    id: 'goldfish',
    name: 'Golden glide',
    text: 'Score 1,000 or more in Lagoon Glide.',
    icon: 'fish',
    game: 'glide',
    score: 1000,
  },
  {
    id: 'quickfin',
    name: 'Quick fins',
    text: 'Score 600 or more in Pop Rush.',
    icon: 'star',
    game: 'pop',
    score: 600,
  },
  {
    id: 'shells',
    name: 'Shell sharp',
    text: 'Score 800 or more in Shell Match.',
    icon: 'clownfish',
    game: 'shells',
    score: 800,
  },
  {
    id: 'bloom',
    name: 'In full bloom',
    text: 'Solve a Daily Bloom puzzle.',
    icon: 'clover',
    game: 'bloom',
    score: 1,
  },
  { id: 'arcade', name: 'Arcade regular', text: 'Finish a round of every minigame.', icon: 'cd' },
]
export const byId = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a]))
export const GAMES = ['glide', 'pop', 'shells', 'bloom']

// Achievements earned by a set of best scores, for example { glide: 1200, pop: 300 }.
export function scoreAchievements(bests) {
  const earned = ACHIEVEMENTS.filter((a) => a.game && (bests?.[a.game] ?? 0) >= a.score).map(
    (a) => a.id,
  )
  if (GAMES.every((g) => (bests?.[g] ?? 0) > 0)) earned.push('arcade')
  return earned
}

const KEY = 'lagoon-achievements'
function read(storage) {
  try {
    const v = JSON.parse(storage?.getItem(KEY) || '{}')
    return {
      unlocked: v.unlocked && typeof v.unlocked === 'object' ? v.unlocked : {},
      pops: +v.pops || 0,
    }
  } catch {
    return { unlocked: {}, pops: 0 }
  }
}
function write(state, storage) {
  try {
    storage?.setItem(KEY, JSON.stringify(state))
  } catch {
    /* storage blocked */
  }
}

export const unlockedIds = (storage = globalThis.localStorage) =>
  new Set(Object.keys(read(storage).unlocked).filter((id) => byId[id]))

// Unlocks an achievement on this device. Returns true the first time and announces it.
export function unlock(id, storage = globalThis.localStorage) {
  if (!byId[id]) return false
  const state = read(storage)
  if (state.unlocked[id]) return false
  state.unlocked[id] = Date.now()
  write(state, storage)
  globalThis.dispatchEvent?.(new CustomEvent('lagoon-achievement', { detail: byId[id] }))
  return true
}

// Counts popped background bubbles.
export function popped(storage = globalThis.localStorage) {
  const state = read(storage)
  state.pops += 1
  write(state, storage)
  if (state.pops >= 25) unlock('popper', storage)
  return state.pops
}

// Unlocks every score achievement that a set of local best scores has earned.
export function checkScores(bests, storage = globalThis.localStorage) {
  return scoreAchievements(bests).filter((id) => unlock(id, storage))
}
