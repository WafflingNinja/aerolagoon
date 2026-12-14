import { useEffect, useRef } from 'react'
// Runs a game's animation frame loop only while it should: the round is running, the tab is
// visible and the canvas is on screen. Anything else stops requestAnimationFrame completely,
// so a game never costs anything when nobody is looking at it. onPause runs when the loop is
// stopped from outside (hidden tab, scrolled away), so the game can show "Paused".
export function useLoop({ running, frame, onPause, target }) {
  const latest = useRef({ frame, onPause })
  latest.current = { frame, onPause }
  useEffect(() => {
    if (!running) return
    let id = 0,
      last = 0,
      visible = !document.hidden,
      onscreen = true
    const tick = (t) => {
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 0
      last = t
      latest.current.frame(dt)
      id = requestAnimationFrame(tick)
    }
    const sync = () => {
      const go = visible && onscreen
      if (go && !id) {
        last = 0
        id = requestAnimationFrame(tick)
      } else if (!go && id) {
        cancelAnimationFrame(id)
        id = 0
        latest.current.onPause?.()
      }
    }
    const onVisibility = () => {
      visible = !document.hidden
      sync()
    }
    document.addEventListener('visibilitychange', onVisibility)
    const io =
      target?.current && 'IntersectionObserver' in window
        ? new IntersectionObserver(([e]) => {
            onscreen = e.isIntersecting
            sync()
          })
        : null
    io?.observe(target.current)
    sync()
    return () => {
      cancelAnimationFrame(id)
      document.removeEventListener('visibilitychange', onVisibility)
      io?.disconnect()
    }
  }, [running])
}
// Sizes a canvas for the screen's pixel density (at most 2x) and returns its 2D context.
export function fitCanvas(canvas, width, height) {
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  canvas.width = Math.round(width * dpr)
  canvas.height = Math.round(height * dpr)
  const ctx = canvas.getContext('2d')
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  return ctx
}
// Draws a sprite once into an offscreen canvas, so each frame only copies pixels.
export function sprite(width, height, draw) {
  const c = document.createElement('canvas')
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  c.width = Math.ceil(width * dpr)
  c.height = Math.ceil(height * dpr)
  const ctx = c.getContext('2d')
  ctx.scale(dpr, dpr)
  draw(ctx)
  c.w = width
  c.h = height
  return c
}
