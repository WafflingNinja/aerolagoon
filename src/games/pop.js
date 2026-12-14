// Pop Rush: the game rules, without any drawing, so they can be tested.
import { seeded } from './random'
export const PW = 640,
  PH = 400,
  ROUND = 30
export function newPop(seed = Date.now()) {
  return {
    t: 0,
    items: [],
    rings: [],
    nextSpawn: 0.2,
    score: 0,
    combo: 0,
    best: 0,
    lastPop: -9,
    popped: 0,
    over: false,
    random: seeded(seed),
  }
}
export const multiplier = (combo) => Math.min(4, 1 + Math.floor(Math.max(0, combo - 1) / 5))
export function stepPop(s, dt) {
  if (s.over) return
  const r = s.random
  s.t = Math.min(ROUND, s.t + dt)
  if (s.t >= ROUND) s.over = true
  if ((s.nextSpawn -= dt) <= 0) {
    s.nextSpawn = Math.max(0.3, 0.5 - s.t * 0.007)
    const roll = r(),
      kind = roll < 0.07 ? 'gold' : roll < 0.2 ? 'urchin' : 'bubble',
      size = kind === 'gold' ? 18 : 16 + r() * 14
    s.items.push({
      kind,
      r: size,
      x: size + r() * (PW - size * 2),
      y: PH + size,
      vy: -(60 + r() * 50 + s.t * 2.5),
      p: r() * 6,
    })
  }
  for (const it of s.items) {
    it.y += it.vy * dt
    it.x += Math.sin(s.t * 2 + it.p) * 18 * dt
    if (it.y < -it.r) {
      it.gone = true
      if (it.kind !== 'urchin') s.combo = 0
    }
  }
  s.items = s.items.filter((it) => !it.gone)
  for (const ring of s.rings) ring.age += dt
  s.rings = s.rings.filter((ring) => ring.age < 0.6)
}
// A click or tap at (x, y). Returns 'pop', 'gold', 'ouch' or null.
export function tapPop(s, x, y) {
  if (s.over) return null
  for (let i = s.items.length - 1; i >= 0; i--) {
    const it = s.items[i],
      dx = x - it.x,
      dy = y - it.y
    if (dx * dx + dy * dy > (it.r + 6) * (it.r + 6)) continue
    s.items.splice(i, 1)
    if (it.kind === 'urchin') {
      s.score = Math.max(0, s.score - 30)
      s.combo = 0
      s.rings.push({ x: it.x, y: it.y, r: it.r, age: 0, text: '-30' })
      return 'ouch'
    }
    s.combo = s.t - s.lastPop < 1.2 ? s.combo + 1 : 1
    s.best = Math.max(s.best, s.combo)
    s.lastPop = s.t
    const points = (it.kind === 'gold' ? 50 : 10) * multiplier(s.combo)
    s.score += points
    s.popped += 1
    s.rings.push({ x: it.x, y: it.y, r: it.r, age: 0, text: '+' + points })
    return it.kind === 'gold' ? 'gold' : 'pop'
  }
  return null
}
