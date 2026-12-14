import React, { useEffect, useRef, useState } from 'react'
import { watchOffscreen } from '../lib/ambient'
import { Art } from '../assets/svg/Art'
import { splitEmoticons } from '../lib/emoticons'
import { useApp } from './ui'
import { to } from '../router'
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const mouse = () => matchMedia('(hover: hover) and (pointer: fine)').matches
const lively = () => ['normal', 'high'].includes(document.documentElement.dataset.fx)

// Plain text with emoticon codes shown as icons. The code stays in the text for copy and paste.
export function Rich({ text }) {
  return splitEmoticons(text).map((part, i) =>
    typeof part === 'string' ? (
      part
    ) : (
      <span
        key={i}
        className={'emo emo-' + part.name}
        role="img"
        aria-label={part.label}
        title={part.code}
      >
        {part.code}
      </span>
    ),
  )
}

// A short sign-in screen on the first visit of a browser session. Any click or key skips it.
export function Splash() {
  const [show, set] = useState(() => {
    if (calm() || !lively() || sessionStorage.getItem('lagoon-splash')) return false
    sessionStorage.setItem('lagoon-splash', 'seen')
    return true
  })
  useEffect(() => {
    if (!show) return
    const hide = () => set(false),
      timer = setTimeout(hide, 1550)
    addEventListener('keydown', hide)
    return () => {
      clearTimeout(timer)
      removeEventListener('keydown', hide)
    }
  }, [show])
  if (!show) return null
  return (
    <div className="splash" aria-hidden="true" onClick={() => set(false)}>
      <div className="splash-card">
        <div className="orbit">
          <Art name="globe" size={78} />
          <div className="ring">
            <Art name="buddy" size={34} />
            <Art name="buddy" size={34} />
          </div>
        </div>
        <b className="wordart">AeroLagoon</b>
        <p>Connecting to the lagoon…</p>
        <div className="progress">
          <i />
        </div>
      </div>
    </div>
  )
}

// Small soap bubbles that drift up from the mouse pointer. Desktop only, never with reduced motion.
export function Trail() {
  useEffect(() => {
    if (!mouse() || calm()) return
    const layer = document.createElement('div')
    layer.className = 'trail'
    layer.setAttribute('aria-hidden', 'true')
    document.body.append(layer)
    let last = 0,
      alive = 0
    function move(e) {
      const now = performance.now()
      if (e.pointerType !== 'mouse' || now - last < 45 || alive >= 14 || !lively()) return
      last = now
      alive++
      const bubble = document.createElement('span'),
        size = 5 + Math.random() * 8
      bubble.style.cssText = `left:${e.clientX}px;top:${e.clientY}px;width:${size}px;height:${size}px;--dx:${(Math.random() - 0.5) * 26}px`
      bubble.addEventListener(
        'animationend',
        () => {
          bubble.remove()
          alive--
        },
        { once: true },
      )
      layer.append(bubble)
    }
    addEventListener('pointermove', move, { passive: true })
    return () => {
      removeEventListener('pointermove', move)
      layer.remove()
    }
  }, [])
  return null
}

// A slow news ticker of real thread titles. It pauses on hover or focus.
export function Ticker() {
  const { widgets } = useApp(),
    items = widgets?.latest,
    ref = useRef(null)
  useEffect(() => watchOffscreen(ref.current), [items?.length])
  if (!items?.length) return null
  const list = (copy) => (
    <ul aria-hidden={copy || undefined}>
      {items.map((t) => (
        <li key={t.id}>
          <a href={to('#thread/' + t.id)} tabIndex={copy ? -1 : undefined}>
            {t.title}
          </a>
        </li>
      ))}
    </ul>
  )
  return (
    <section className="ticker" aria-label="Latest discussions" ref={ref}>
      <a className="ticker-label" href={to('latest')}>
        <Art name="star" size={20} />
        <span>Fresh in the lagoon</span>
      </a>
      <div className="ticker-track">
        <div className="ticker-belt" style={{ '--speed': Math.max(24, items.length * 9) + 's' }}>
          {list(false)}
          {list(true)}
        </div>
      </div>
    </section>
  )
}

// 88×31 buttons, the badges every personal homepage had in its footer.
export function Badges() {
  return (
    <div className="badges">
      <a className="b88 b-blue" href={to('privacy')} title="Read the privacy policy">
        <i>
          <Art name="heart" size={18} />
        </i>
        <span>
          NO ADS<small>no analytics</small>
        </span>
      </a>
      <span className="b88 b-silver">
        <i>
          <Art name="globe" size={18} />
        </i>
        <span>
          BEST VIEWED<small>at 1024×768</small>
        </span>
      </span>
      <span className="b88 b-aqua">
        <i>
          <Art name="drop" size={18} />
        </i>
        <span>
          BUBBLES<small>inside!</small>
        </span>
      </span>
      <span className="b88 b-orange">
        <i>
          <Art name="star" size={18} />
        </i>
        <span>
          Y2K<small>compliant</small>
        </span>
      </span>
    </div>
  )
}

export function BackToTop() {
  return (
    <button
      type="button"
      className="gel totop"
      onClick={() => {
        scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' })
        document.querySelector('main')?.focus({ preventScroll: true })
      }}
    >
      ▲ Back to top
    </button>
  )
}
