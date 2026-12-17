import React, { useEffect, useRef, useState } from 'react'
import { Volume2, VolumeX, Sun, Sunset, Moon, Palette } from 'lucide-react'
import { Art } from '../assets/svg/Art'
import { prefs } from '../api/auth'
import { useApp, Empty, Panel } from './ui'
import { Stats } from './Widgets'
import { tone } from '../lib/sound'
import { LINKS } from '../legal/pages'
import { Badges, BackToTop } from './Retro'
import { banStatus } from '../lib/bans'
import { bubbleCount, THEME_LABELS } from '../lib/look'
import { watchOffscreen } from '../lib/ambient'
import { popped } from '../lib/achievements'
import { to } from '../router'
import { DONATE, BITCOIN } from '../lib/donate'
const Customize = React.lazy(() => import('./Customize'))
export function Options() {
  const { me, theme, sound, refresh, setLook } = useApp(),
    [error, set] = useState(false),
    [open, show] = useState(false)
  async function change(key, value) {
    set(false)
    if (me) {
      try {
        await prefs({ ['p_' + key]: value })
      } catch {
        set(true)
        return
      }
    } else localStorage.setItem('guest-' + key, value)
    refresh()
  }
  const next = theme === 'Day' ? 'Sunset' : 'Day'
  return (
    <div className="row options">
      <button
        className="gel"
        title={'Switch to ' + next}
        aria-label="Switch theme"
        onClick={() => setLook({ theme: next })}
      >
        {theme === 'Day' || theme === 'Mint' ? (
          <Sun size={19} />
        ) : theme === 'Sunset' ? (
          <Sunset size={19} />
        ) : (
          <Moon size={19} />
        )}
        <span>{THEME_LABELS[theme].split(' ')[0]}</span>
      </button>
      <button
        className="gel"
        aria-label="Customize the site"
        title="Customize"
        aria-haspopup="dialog"
        onClick={() => show(true)}
      >
        <Palette size={19} />
      </button>
      <button
        className="gel"
        aria-label="Sound"
        aria-pressed={sound}
        onClick={() => {
          if (!sound) tone()
          change('sound', !sound)
        }}
      >
        {sound ? <Volume2 size={19} /> : <VolumeX size={19} />}
      </button>
      {error && <small role="alert">Could not save preference</small>}
      {open && (
        <React.Suspense fallback={null}>
          <Customize close={() => show(false)} />
        </React.Suspense>
      )}
    </div>
  )
}
// Ambient soap bubbles behind the page. How many depends on the effects level; none at low or
// off. Their animation is composited (transform only) and pauses in the background.
export function Bubbles() {
  const { sound, fx } = useApp(),
    count = bubbleCount(fx)
  useEffect(() => {
    if (!count) return
    const sky = document.querySelector('.sky svg')
    if (!sky) return
    let id = 0
    function scroll() {
      if (!id)
        id = requestAnimationFrame(() => {
          sky.style.transform = `translateY(${-Math.min(scrollY / 30, 24)}px)`
          id = 0
        })
    }
    addEventListener('scroll', scroll, { passive: true })
    return () => {
      removeEventListener('scroll', scroll)
      cancelAnimationFrame(id)
      sky.style.transform = ''
    }
  }, [count])
  if (!count) return null
  // Bubbles float only in the strips beside the page, never behind text. Content that overlaps
  // a moving layer has to be composited separately on every frame, which is what made
  // scrolling and idle pages heavy before.
  const bubble = (i) => (
    <span
      key={i}
      className="soap"
      style={{
        left: `${8 + ((i * 37) % 50)}%`,
        width: 14 + ((i * 23) % 30),
        animationDuration: `${18 + i * 2}s`,
        animationDelay: `${-i * 7}s`,
      }}
      onPointerDown={(e) => {
        if (sound) tone(940)
        const el = e.currentTarget
        el.classList.add('pop')
        setTimeout(() => el.classList.remove('pop'), 1600)
        popped()
      }}
    />
  )
  const half = Math.ceil(count / 2)
  return (
    <div className="bubbles" aria-hidden="true">
      <div className="strip left">{Array.from({ length: half }, (_, i) => bubble(i * 2))}</div>
      <div className="strip right">
        {Array.from({ length: count - half }, (_, i) => bubble(i * 2 + 1))}
      </div>
    </div>
  )
}
// Only this small element re-renders every second, not the whole footer.
function Clock() {
  const [date, set] = useState(() => new Date())
  useEffect(() => {
    const t = setInterval(() => {
      if (!document.hidden) set(new Date())
    }, 1000)
    return () => clearInterval(t)
  }, [])
  return <time>{date.toLocaleTimeString()}</time>
}
export function Footer() {
  const { theme } = useApp(),
    ref = useRef(null)
  useEffect(() => watchOffscreen(ref.current), [])
  return (
    <footer ref={ref}>
      <div className="row">
        <b>© {new Date().getFullYear()} AeroLagoon</b>
        <a href={to('home')}>Home</a>
        <a href={to('forums')}>Forums</a>
        <a href={to('games')}>Games</a>
        <a href={to('members')}>Members</a>
        {DONATE ? (
          <a className="donate" href={DONATE.url} target="_blank" rel="noopener noreferrer">
            <Art name="heart" size={16} /> Support AeroLagoon
          </a>
        ) : (
          BITCOIN && (
            <button
              className="donate link"
              onClick={() => document.getElementById('support')?.scrollIntoView()}
            >
              <Art name="heart" size={16} /> Support AeroLagoon
            </button>
          )
        )}
        <span className="spacer" />
        <Stats />
        <span>{THEME_LABELS[theme] || theme}</span>
        <Clock />
      </div>
      <div className="row footer-extras">
        <Badges />
        <span className="spacer" />
        <BackToTop />
      </div>
      <nav className="legal" aria-label="Legal">
        {LINKS.map(([id, label]) => (
          <a key={id} href={to('#' + id)}>
            {label}
          </a>
        ))}
      </nav>
      <div className="shoal">
        <Art name="clownfish" size={42} />
        <Art name="fish" size={30} />
        <Art name="fish" size={22} />
      </div>
    </footer>
  )
}
export function Problem({ code }) {
  const text = {
    403: 'This part of the lagoon is restricted.',
    404: 'This page has drifted away.',
    500: 'Something went wrong while opening this page.',
    offline: 'The lagoon is offline. Check your connection.',
  }
  return (
    <Panel title={code === 'offline' ? 'Connection lost' : 'Error ' + code} icon="drop">
      <Empty>
        {text[code]} <a href={to('home')}>Go home</a>{' '}
        <button className="gel" onClick={() => location.reload()}>
          Retry
        </button>
      </Empty>
    </Panel>
  )
}
export class Boundary extends React.Component {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? <Problem code="500" /> : this.props.children
  }
}
// A slim note for guests who arrive on an inner page, for example from a shared thread link.
const QUIET = [
  'home',
  'login',
  'register',
  'forgot',
  'reset',
  'privacy',
  'terms',
  'rules',
  'cookies',
  'copyright',
  'about',
]
export function GuestBar({ route }) {
  const [hidden, hide] = useState(() => sessionStorage.getItem('guest-bar') === 'hidden')
  if (hidden || QUIET.includes(route)) return null
  return (
    <aside className="guest-bar" aria-label="Guest welcome">
      <Art name="dolphin" size={26} />
      <p>
        You are reading AeroLagoon as a guest. <a href={to('home')}>See what it is about</a>, or
        join for free to post and reply.
      </p>
      <a className="gel lime" href={to('register')}>
        Join
      </a>
      <button
        className="gel white"
        aria-label="Hide guest welcome"
        onClick={() => {
          sessionStorage.setItem('guest-bar', 'hidden')
          hide(true)
        }}
      >
        ×
      </button>
    </aside>
  )
}
// Shown on every page while the signed-in member is banned, with the moderators' message.
export function BanNotice({ ban }) {
  const status = banStatus(ban)
  if (!status) return null
  return (
    <aside className="guest-bar ban-notice" role="alert">
      <Art name="flag" size={26} />
      <p>
        <b>{status}</b> You can read the forum but cannot post, reply, shout, react or send
        messages.
        {ban.reason && (
          <>
            <br />
            Message from the moderators: “{ban.reason}”
          </>
        )}
      </p>
    </aside>
  )
}
