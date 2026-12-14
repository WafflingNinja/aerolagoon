// Site-wide appearance settings: theme, accent colour, background, effects, text size and
// density. Guests keep them in localStorage; members also store them in user_settings.look
// (validated again by the save_look database function). Every value is checked against a fixed
// list here, so nothing a person types can reach the page's styles.

export const THEMES = ['Day', 'Sunset', 'Night', 'Aurora', 'Mint']
export const THEME_LABELS = {
  Day: 'Day lagoon',
  Sunset: 'Sunset',
  Night: 'Night swim',
  Aurora: 'Aurora',
  Mint: 'Mint spring',
}
// Accent colours. "gold" and "pearl" are unlocked by achievements (see src/lib/achievements.js).
// "theme" keeps the colours that belong to the chosen theme.
export const ACCENTS = {
  theme: null,
  aqua: '#19b5fe',
  lime: '#5cc41a',
  orange: '#ff8a00',
  pink: '#ff5fa2',
  violet: '#8a5cff',
  teal: '#00b3a4',
  gold: '#e3a700',
  pearl: '#9fb7d9',
}
export const LOCKED_ACCENTS = { gold: 'goldfish', pearl: 'explorer' }
export const BACKGROUNDS = {
  lagoon: 'Lagoon scenery',
  sky: 'Clear sky',
  aurora: 'Aurora glow',
  grid: 'Retro grid',
  plain: 'Plain',
}
export const EFFECTS = {
  off: 'Off: no motion at all',
  low: 'Low: still scenery, no ambient motion',
  normal: 'Normal: a few bubbles and the ticker',
  high: 'High: more bubbles and drifting clouds',
}
export const SIZES = { small: 'Small', normal: 'Normal', large: 'Large', xl: 'Extra large' }
export const DENSITIES = { cozy: 'Cozy', compact: 'Compact' }

export const DEFAULT_LOOK = {
  theme: 'Day',
  accent: 'theme',
  background: 'lagoon',
  effects: 'normal',
  size: 'normal',
  density: 'cozy',
  cursors: true,
  // True once the person picked an effects level, so automatic tuning never overrides them.
  chosen: false,
}

const pick = (value, allowed, fallback) =>
  (Array.isArray(allowed) ? allowed : Object.keys(allowed)).includes(value) ? value : fallback

// Returns a complete, valid look from any input. Unknown keys are dropped.
export function cleanLook(input, unlocked = null) {
  const v = input && typeof input === 'object' ? input : {}
  let accent = pick(v.accent, ACCENTS, DEFAULT_LOOK.accent)
  if (unlocked && LOCKED_ACCENTS[accent] && !unlocked.has(LOCKED_ACCENTS[accent]))
    accent = DEFAULT_LOOK.accent
  return {
    theme: pick(v.theme, THEMES, DEFAULT_LOOK.theme),
    accent,
    background: pick(v.background, BACKGROUNDS, DEFAULT_LOOK.background),
    effects: pick(v.effects, EFFECTS, DEFAULT_LOOK.effects),
    size: pick(v.size, SIZES, DEFAULT_LOOK.size),
    density: pick(v.density, DENSITIES, DEFAULT_LOOK.density),
    cursors: v.cursors !== false,
    chosen: v.chosen === true,
  }
}

const KEY = 'lagoon-look'
export function loadLook(storage = globalThis.localStorage) {
  try {
    const saved = JSON.parse(storage?.getItem(KEY) || 'null')
    if (saved) return cleanLook(saved)
    // Older versions kept only the theme.
    return cleanLook({ theme: storage?.getItem('guest-theme') })
  } catch {
    return cleanLook({})
  }
}
export function storeLook(look, storage = globalThis.localStorage) {
  try {
    storage?.setItem(KEY, JSON.stringify(cleanLook(look)))
  } catch {
    /* storage full or blocked: the look still applies for this visit */
  }
}

const reducedMotion = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
// The effects level actually used: reduced motion always wins.
export const effectiveEffects = (look) => (reducedMotion() ? 'off' : look.effects)

// Writes the look onto <html> as data attributes and two colour variables.
export function applyLook(look, root = document.documentElement) {
  const l = cleanLook(look)
  root.dataset.theme = l.theme
  root.dataset.bg = l.background
  root.dataset.fx = effectiveEffects(l)
  root.dataset.size = l.size
  root.dataset.density = l.density
  root.dataset.cursors = l.cursors ? 'on' : 'off'
  root.dataset.accent = l.accent
  root.dataset.tone = ['Sunset', 'Night', 'Aurora'].includes(l.theme) ? 'dark' : 'light'
  if (ACCENTS[l.accent]) root.style.setProperty('--accent', ACCENTS[l.accent])
  else root.style.removeProperty('--accent')
}

// Number of ambient soap bubbles for an effects level.
export const bubbleCount = (fx) => ({ off: 0, low: 0, normal: 6, high: 12 })[fx] ?? 0
