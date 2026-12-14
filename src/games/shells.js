// Shell Match: a pairs memory game. Every function returns a new state for React.
import { shuffle, clamp } from './random'
export const SHELL_ICONS = [
  'dolphin',
  'fish',
  'clownfish',
  'clover',
  'star',
  'heart',
  'globe',
  'drop',
]
export function newShells(random = Math.random) {
  const cards = shuffle([...SHELL_ICONS, ...SHELL_ICONS], random).map((icon, id) => ({
    id,
    icon,
    open: false,
    done: false,
  }))
  return { cards, picks: [], moves: 0, pairs: 0 }
}
// Turns a card over. Ignored while two unmatched cards are showing.
export function flip(s, id) {
  const card = s.cards[id]
  if (!card || card.open || card.done || s.picks.length === 2) return s
  const cards = s.cards.map((c) => (c.id === id ? { ...c, open: true } : c))
  const picks = [...s.picks, id]
  if (picks.length < 2) return { ...s, cards, picks }
  const [a, b] = picks,
    moves = s.moves + 1
  if (cards[a].icon !== cards[b].icon) return { ...s, cards, picks, moves }
  return {
    ...s,
    moves,
    pairs: s.pairs + 1,
    picks: [],
    cards: cards.map((c) => (c.id === a || c.id === b ? { ...c, done: true } : c)),
  }
}
// Turns two unmatched cards back over.
export const settle = (s) =>
  s.picks.length === 2
    ? {
        ...s,
        picks: [],
        cards: s.cards.map((c) => (s.picks.includes(c.id) ? { ...c, open: false } : c)),
      }
    : s
export const finished = (s) => s.pairs === SHELL_ICONS.length
export const shellScore = (moves, seconds) =>
  clamp(1000 - Math.max(0, moves - 8) * 25 - Math.floor(seconds) * 3, 50, 1000)
