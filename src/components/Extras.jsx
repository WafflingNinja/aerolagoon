import React, { useEffect, useState } from 'react'
import { Volume2, VolumeX, Sun, Sunset } from 'lucide-react'
import { Art } from '../assets/svg/Art'
import { prefs } from '../api/auth'
import { useApp, Empty, Panel } from './ui'
import { Stats } from './Widgets'
import { tone } from '../lib/sound'
import { LINKS } from '../pages/Legal'
import { Badges, BackToTop } from './Retro'
import { banStatus } from '../lib/bans'
export function Options() {
  const { me, theme, sound, refresh } = useApp(),
    [error, set] = useState(false)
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
  return (
    <div className="row options">
      <button
        className="gel"
        title={'Switch to ' + (theme === 'Day' ? 'Sunset' : 'Day')}
        aria-label="Switch theme"
        onClick={() => change('theme', theme === 'Day' ? 'Sunset' : 'Day')}
      >
        {theme === 'Day' ? <Sun size={19} /> : <Sunset size={19} />}
        <span>{theme}</span>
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
    </div>
  )
}
export function Bubbles() {
  const { sound } = useApp()
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const sky = document.querySelector('.sky svg')
    let id
    function scroll() {
      if (!id)
        id = requestAnimationFrame(() => {
          sky.style.transform = `translateY(${-Math.min(scrollY / 30, 24)}px)`
          id = 0
        })
    }
    addEventListener('scroll', scroll)
    return () => {
      removeEventListener('scroll', scroll)
      cancelAnimationFrame(id)
    }
  }, [])
  return (
    <div className="bubbles" aria-hidden="true">
      {Array.from({ length: 12 }, (_, i) => (
        <span
          key={i}
          className="soap"
          style={{
            left: `${i % 2 ? 96 - (i % 4) : 1 + (i % 3)}%`,
            width: 18 + ((i * 23) % 48),
            animationDuration: `${18 + i * 2}s`,
            animationDelay: `${-i * 7}s`,
          }}
          onPointerDown={(e) => {
            if (sound) tone(940)
            const bubble = e.currentTarget
            bubble.classList.add('pop')
            setTimeout(() => bubble.classList.remove('pop'), 1600)
          }}
        />
      ))}
    </div>
  )
}
export function Footer() {
  const { theme } = useApp(),
    [date, set] = useState(new Date())
  useEffect(() => {
    const t = setInterval(() => set(new Date()), 1000)
    return () => clearInterval(t)
  }, [])
  return (
    <footer>
      <div className="row">
        <b>© {date.getFullYear()} AeroLagoon</b>
        <a href="#home">Home</a>
        <a href="#forums">Forums</a>
        <a href="#members">Members</a>
        <span className="spacer" />
        <Stats />
        <span>{theme}</span>
        <time>{date.toLocaleTimeString()}</time>
      </div>
      <div className="row footer-extras">
        <Badges />
        <span className="spacer" />
        <BackToTop />
      </div>
      <nav className="legal" aria-label="Legal">
        {LINKS.map(([id, label]) => (
          <a key={id} href={'#' + id}>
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
        {text[code]} <a href="#home">Go home</a>{' '}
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
]
export function GuestBar({ route }) {
  const [hidden, hide] = useState(() => sessionStorage.getItem('guest-bar') === 'hidden')
  if (hidden || QUIET.includes(route)) return null
  return (
    <aside className="guest-bar" aria-label="Guest welcome">
      <Art name="dolphin" size={26} />
      <p>
        You are reading AeroLagoon as a guest. <a href="#home">See what it is about</a>, or join for
        free to post and reply.
      </p>
      <a className="gel lime" href="#register">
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
