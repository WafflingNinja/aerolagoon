// Lagoon Glide: the game rules, without any drawing, so they can be tested.
import { seeded, clamp } from './random'
export const W = 640,
  H = 360,
  DOLPHIN_X = 96
const GOLD_AFTER = 12, // seconds before the first golden bubble
  GOLD_GAP = 6 // at least this many seconds between golden bubbles
export function newGlide(seed = Date.now()) {
  return {
    t: 0,
    y: H / 2,
    vy: 0,
    lives: 3,
    points: 0,
    score: 0,
    caught: 0,
    hurt: 0,
    speed: 200,
    items: [],
    nextBubble: 0.6,
    nextJelly: 1.8,
    nextGold: GOLD_AFTER,
    over: false,
    random: seeded(seed),
  }
}
// Moves the game on by dt seconds. input.dir is -1 (up), 0 or 1 (down); input.target is a y
// position to swim towards (touch and mouse drag) or null. Returns what happened, for sounds.
export function stepGlide(s, dt, input = {}) {
  const events = []
  if (s.over) return events
  const r = s.random
  s.t += dt
  s.speed = Math.min(460, 200 + s.t * 7)
  if (input.target != null) s.vy = clamp((input.target - s.y) * 7, -420, 420)
  else s.vy = clamp((s.vy + (input.dir || 0) * 1500 * dt) * Math.pow(0.04, dt), -420, 420)
  s.y = clamp(s.y + s.vy * dt, 24, H - 24)
  s.points += 8 * dt
  s.hurt = Math.max(0, s.hurt - dt)
  if ((s.nextBubble -= dt) <= 0) {
    s.nextBubble = 0.7
    const gold = s.t >= s.nextGold && r() < 0.25
    if (gold) s.nextGold = s.t + GOLD_GAP
    s.items.push({
      kind: gold ? 'gold' : 'bubble',
      x: W + 20,
      y: 30 + r() * (H - 60),
      r: 12,
      p: r() * 6,
    })
  }
  if ((s.nextJelly -= dt) <= 0) {
    s.nextJelly = Math.max(0.55, 1.7 - s.t * 0.02)
    s.items.push({ kind: 'jelly', x: W + 30, y: 30 + r() * (H - 60), r: 17, p: r() * 6 })
  }
  for (const it of s.items) {
    it.x -= s.speed * (it.kind === 'jelly' ? 0.85 : 1) * dt
    if (it.kind === 'jelly') it.y = clamp(it.y + Math.sin(s.t * 3 + it.p) * 40 * dt, 20, H - 20)
    const dx = it.x - DOLPHIN_X,
      dy = it.y - s.y,
      reach = it.r + 16
    if (dx * dx + dy * dy > reach * reach) continue
    if (it.kind === 'jelly') {
      if (s.hurt > 0) continue
      s.lives -= 1
      s.hurt = 1.3
      events.push('hit')
      if (s.lives <= 0) s.over = true
    } else {
      s.points += it.kind === 'gold' ? 100 : 25
      s.caught += 1
      it.gone = true
      events.push(it.kind)
    }
  }
  s.items = s.items.filter((it) => !it.gone && it.x > -40)
  s.score = Math.floor(s.points)
  if (s.over) events.push('over')
  return events
}
