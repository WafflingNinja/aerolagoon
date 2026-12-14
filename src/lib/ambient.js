// Keeps decorative motion cheap: it stops while the tab is hidden or the window is in the
// background, stops for elements that are scrolled out of view, and can measure whether the
// device keeps up.

// Sets data-paused on <html> while the page is hidden, the window has lost focus, or nobody has
// touched the page for a while (someone reading a long thread). CSS pauses every ambient
// animation under it (see styles/effects.css). Any input starts them again at once.
export const IDLE_MS = 10000
export function watchPause(root = document.documentElement, idleMs = IDLE_MS) {
  let last = performance.now()
  const update = () => {
    const idle = performance.now() - last > idleMs
    const pause = document.hidden || !document.hasFocus() || idle
    // Only touch the attribute when it changes, so styles are not recalculated every check.
    if (pause !== 'paused' in root.dataset) {
      if (pause) root.dataset.paused = ''
      else delete root.dataset.paused
    }
  }
  const active = () => {
    const wasIdle = performance.now() - last > idleMs
    last = performance.now()
    if (wasIdle) update()
  }
  update()
  const timer = setInterval(update, 2000)
  const inputs = ['pointermove', 'pointerdown', 'keydown', 'scroll', 'wheel', 'touchstart']
  for (const type of inputs) addEventListener(type, active, { passive: true })
  document.addEventListener('visibilitychange', update)
  addEventListener('blur', update)
  addEventListener('focus', update)
  return () => {
    clearInterval(timer)
    for (const type of inputs) removeEventListener(type, active)
    document.removeEventListener('visibilitychange', update)
    removeEventListener('blur', update)
    removeEventListener('focus', update)
  }
}

// Adds the class "offscreen" to an element while it is outside the viewport.
export function watchOffscreen(element) {
  if (!element || !('IntersectionObserver' in globalThis)) return () => {}
  const io = new IntersectionObserver(([entry]) =>
    element.classList.toggle('offscreen', !entry.isIntersecting),
  )
  io.observe(element)
  return () => io.disconnect()
}

// Median of a list of numbers.
export function median(values) {
  if (!values.length) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const mid = sorted.length >> 1
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

// True when frames are slow enough that ambient effects should be lowered.
export const tooSlow = (frameTimes) => frameTimes.length >= 20 && median(frameTimes) > 30

// Measures frame times for a short window while the page is visible, then calls done(frames).
// The loop always ends, and ends early if the tab is hidden.
export function sampleFrames(ms, done) {
  const times = []
  let last = 0,
    id = 0
  const start = performance.now()
  function tick(t) {
    if (last) times.push(t - last)
    last = t
    if (document.hidden) return done([])
    if (t - start < ms) id = requestAnimationFrame(tick)
    else done(times)
  }
  id = requestAnimationFrame(tick)
  return () => cancelAnimationFrame(id)
}
