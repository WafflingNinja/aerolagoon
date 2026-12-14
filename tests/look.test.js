// @vitest-environment jsdom
import { it, expect } from 'vitest'
import {
  cleanLook,
  loadLook,
  storeLook,
  applyLook,
  DEFAULT_LOOK,
  bubbleCount,
} from '../src/lib/look'
const memory = (data = {}) => ({
  getItem: (k) => data[k] ?? null,
  setItem: (k, v) => (data[k] = String(v)),
  data,
})
it('keeps only known values and fills in defaults', () => {
  const look = cleanLook({
    theme: 'Night',
    accent: 'url(javascript:alert(1))',
    background: '<script>',
    effects: 'low',
    size: 'xl',
    density: 'compact',
    cursors: false,
    extra: 'dropped',
  })
  expect(look).toEqual({
    ...DEFAULT_LOOK,
    theme: 'Night',
    effects: 'low',
    size: 'xl',
    density: 'compact',
    cursors: false,
  })
  expect(cleanLook(null)).toEqual(DEFAULT_LOOK)
  expect(cleanLook('Night')).toEqual(DEFAULT_LOOK)
})
it('refuses locked accent colours until their achievement is unlocked', () => {
  expect(cleanLook({ accent: 'gold' }, new Set()).accent).toBe('theme')
  expect(cleanLook({ accent: 'gold' }, new Set(['goldfish'])).accent).toBe('gold')
  expect(cleanLook({ accent: 'pink' }, new Set()).accent).toBe('pink')
})
it('reads and writes the look, and upgrades the old theme setting', () => {
  expect(loadLook(memory({ 'guest-theme': 'Sunset' })).theme).toBe('Sunset')
  const store = memory()
  storeLook({ theme: 'Mint', effects: 'off', junk: 1 }, store)
  expect(JSON.parse(store.data['lagoon-look'])).not.toHaveProperty('junk')
  expect(loadLook(store)).toMatchObject({ theme: 'Mint', effects: 'off' })
  expect(loadLook(memory({ 'lagoon-look': '{broken' }))).toEqual(DEFAULT_LOOK)
})
it('writes the look onto the page as data attributes', () => {
  window.matchMedia = () => ({ matches: false })
  const root = document.createElement('html')
  applyLook({ theme: 'Aurora', accent: 'lime', effects: 'high', background: 'grid' }, root)
  expect(root.dataset).toMatchObject({ theme: 'Aurora', tone: 'dark', fx: 'high', bg: 'grid' })
  expect(root.style.getPropertyValue('--accent')).toBe('#5cc41a')
  applyLook({ accent: 'theme' }, root)
  expect(root.style.getPropertyValue('--accent')).toBe('')
  // Reduced motion always wins over the chosen effects level.
  window.matchMedia = () => ({ matches: true })
  applyLook({ effects: 'high' }, root)
  expect(root.dataset.fx).toBe('off')
  expect(bubbleCount('off') + bubbleCount('low')).toBe(0)
})
