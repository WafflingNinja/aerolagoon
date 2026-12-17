import React, { useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { directory } from './api/client'
import { useRoute, authCallback, to, go } from './router'
import { AppContext, Feedback } from './components/ui'
import { Paint, Art } from './assets/svg/Art'
import { Home } from './pages/Home'
import { PAGES as LEGAL_PAGES } from './legal/pages'
import { watchAuth, account, logout, prefs, takeWelcome, saveLook } from './api/auth'
import { loadLook, storeLook, applyLook, cleanLook, effectiveEffects } from './lib/look'
import { watchPause, sampleFrames, tooSlow } from './lib/ambient'
import { unlock } from './lib/achievements'
import { Person } from './components/ui'
import './styles/base.css'
import './styles/forum.css'
import { widgets, connect } from './api/community'
import { BellMenu, Community } from './pages/Community'
import { staff } from './components/Moderation'
const Admin = React.lazy(() => import('./pages/Admin'))
import { Left, Right, Stats } from './components/Widgets'
import './styles/community.css'
import { Sky, Lagoon } from './assets/svg/Lagoon'
import { Options, Bubbles, Footer, Problem, Boundary } from './components/Extras'
import { tone } from './lib/sound'
import { Menu, Search, Users, MessagesSquare, House, Gamepad2 } from 'lucide-react'
import './styles/polish.css'
import './styles/retro.css'
import './styles/themes.css'
import './styles/effects.css'
import { Splash, Trail, Ticker } from './components/Retro'
import { GuestBar, BanNotice } from './components/Extras'
const Forum = React.lazy(() =>
  import('./pages/Forum').then((m) => ({
    default: ({ name }) =>
      name === 'search' ? (
        <m.Search />
      ) : name === 'thread' || name === 'post' ? (
        <m.Thread />
      ) : (
        <m.Board />
      ),
  })),
)
// Pages that most visits never open load on demand, in their own files.
const accountPages = () => import('./pages/Account')
const named = (load, name) => React.lazy(() => load().then((m) => ({ default: m[name] })))
const Auth = named(accountPages, 'Auth'),
  Forgot = named(accountPages, 'Forgot'),
  Reset = named(accountPages, 'Reset'),
  Members = named(accountPages, 'Members')
const Legal = named(() => import('./pages/Legal'), 'Legal')
const Games = named(() => import('./pages/Games'), 'Games')
// Apply the saved look before the first render, so the page never flashes the default theme.
applyLook(loadLook())
const KONAMI = 'ArrowUp ArrowUp ArrowDown ArrowDown ArrowLeft ArrowRight ArrowLeft ArrowRight b a'
// A short parade of fish across the screen, removed when it finishes.
function parade() {
  if (['off', 'low'].includes(document.documentElement.dataset.fx)) return
  const layer = document.createElement('div')
  layer.className = 'parade'
  layer.setAttribute('aria-hidden', 'true')
  layer.innerHTML = '<i></i><i></i><i></i><i></i><i></i>'
  document.body.append(layer)
  setTimeout(() => layer.remove(), 7000)
}
const HOME_TITLE = document.title,
  TITLES = {
    forums: 'Forums',
    latest: 'Latest discussions',
    members: 'Members',
    member: 'Member',
    games: 'Lagoon Arcade',
    game: 'Lagoon Arcade',
    search: 'Search',
    login: 'Log in',
    register: 'Join',
    forgot: 'Reset your password',
    reset: 'Choose a new password',
    rules: 'Community Rules',
    privacy: 'Privacy Policy',
    terms: 'Terms of Service',
    cookies: 'Cookies and storage',
    copyright: 'Copyright notices',
    about: 'About and security',
    messages: 'Messages',
    compose: 'New message',
    notifications: 'Notifications',
    saved: 'Saved',
    following: 'Following',
    unread: 'Unread',
    admin: 'Dashboard',
  }
function App() {
  const route = useRoute(),
    [categories, set] = useState(),
    [error, fail] = useState(),
    [revision, bump] = useState(0)
  useEffect(() => {
    directory().then(set).catch(fail)
  }, [revision])
  const [uid, identify] = useState(),
    [me, profile] = useState(null)
  useEffect(() => watchAuth(identify, () => go('reset')), [])
  useEffect(() => {
    let valid = true
    if (uid)
      account(uid)
        .then((p) => valid && profile(p))
        .catch(fail)
    else profile(null)
    return () => {
      valid = false
    }
  }, [uid, revision])
  useEffect(() => {
    if (!uid) return
    const beat = () => {
      if (!document.hidden) prefs({ p_online: true }).catch(() => {})
    }
    beat()
    const timer = setInterval(beat, 60000)
    return () => clearInterval(timer)
  }, [uid])
  const { name } = route,
    callbackMessage = authCallback?.error
      ? `That email link did not work: ${authCallback.error.replace(/\.$/, '')}. Request a new one and try again.`
      : ['signup', 'email_change'].includes(authCallback?.type)
        ? 'Your email address is confirmed. Welcome to the lagoon!'
        : ''
  // Each address gets its own title and canonical link, for tabs, history and search engines.
  // A discussion sets its own title once it loads.
  useEffect(() => {
    const canonical = document.querySelector('link[rel=canonical]')
    if (canonical) canonical.href = location.origin + to(route.hash)
    if (name === 'thread' || name === 'post') return
    const board =
      name === 'board' && categories?.flatMap((c) => c.boards).find((b) => b.id == route.id)
    const label = name === 'home' ? '' : board ? board.name : TITLES[name]
    document.title = label ? `${label} • AeroLagoon` : HOME_TITLE
  }, [route.hash, categories])
  const [hideCallback, hide] = useState(false),
    [menu, open] = useState(false),
    [notice, toast] = useState(''),
    [online, network] = useState(navigator.onLine)
  const [look, setLookState] = useState(loadLook),
    sound = me?.settings.sound ?? localStorage.getItem('guest-sound') === 'true',
    theme = look.theme,
    fx = effectiveEffects(look),
    saveTimer = useRef(0)
  // A member's saved look replaces the one on this device when they log in.
  useEffect(() => {
    const saved = me?.settings?.look
    if (saved && Object.keys(saved).length) {
      const next = cleanLook(saved)
      setLookState(next)
      storeLook(next)
    } else if (me?.settings?.theme && !localStorage.getItem('lagoon-look'))
      setLookState((l) => cleanLook({ ...l, theme: me.settings.theme }))
  }, [me?.id])
  useEffect(() => {
    applyLook(look)
  }, [look])
  // Changes apply at once; members' changes are saved to their account shortly after.
  const setLook = (patch) => {
    setLookState((current) => {
      const next = cleanLook({ ...current, ...patch })
      storeLook(next)
      if (me) {
        clearTimeout(saveTimer.current)
        saveTimer.current = setTimeout(() => saveLook(next).catch(() => {}), 700)
      }
      return next
    })
  }
  useEffect(() => watchPause(), [])
  // If this device cannot keep up with the ambient effects, lower them once, unless the
  // person already chose a level.
  useEffect(() => {
    if (look.chosen || !['normal', 'high'].includes(fx) || sessionStorage.getItem('lagoon-probe'))
      return
    let stop = () => {}
    const timer = setTimeout(() => {
      sessionStorage.setItem('lagoon-probe', 'done')
      stop = sampleFrames(2500, (frames) => {
        if (!tooSlow(frames)) return
        setLook({ effects: 'low' })
        toast('Effects were lowered to keep the lagoon smooth. Change this in Customize.')
      })
    }, 3000)
    return () => {
      clearTimeout(timer)
      stop()
    }
  }, [])
  useEffect(() => {
    const announce = (e) => toast('Achievement unlocked: ' + e.detail.name + '!')
    let typed = []
    const secret = (e) => {
      if (e.target.closest?.('input, textarea, select, [contenteditable]')) return
      typed = [...typed, e.key].slice(-10)
      if (typed.join(' ') === KONAMI) {
        typed = []
        parade()
        unlock('explorer')
      }
    }
    addEventListener('lagoon-achievement', announce)
    addEventListener('keydown', secret)
    return () => {
      removeEventListener('lagoon-achievement', announce)
      removeEventListener('keydown', secret)
    }
  }, [])
  useEffect(() => {
    const watch = () => network(navigator.onLine),
      escape = (e) => {
        if (e.key === 'Escape') {
          open(false)
          document.querySelectorAll('nav details').forEach((d) => (d.open = false))
        }
      },
      click = (e) => {
        if (sound && e.target.closest('button')) tone(400)
        document.querySelectorAll('nav details[open]').forEach((d) => {
          if (!d.contains(e.target)) d.open = false
        })
      }
    addEventListener('online', watch)
    addEventListener('offline', watch)
    addEventListener('keydown', escape)
    addEventListener('click', click)
    return () => {
      removeEventListener('online', watch)
      removeEventListener('offline', watch)
      removeEventListener('keydown', escape)
      removeEventListener('click', click)
    }
  }, [sound])
  useEffect(() => {
    if (me && takeWelcome()) {
      toast(me.username + ' has just signed in.')
      if (sound) tone(660)
    }
  }, [me])
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => toast(''), 5000)
    return () => clearTimeout(timer)
  }, [notice])
  const [data, populate] = useState(),
    [events, update] = useState({})
  useEffect(
    () =>
      connect(uid, (table, type, row) => {
        if (type === 'INSERT' && table === 'notifications') {
          toast('New activity: ' + row.label)
          if (sound) tone(row.target.startsWith('messages/') ? 855 : 730)
        }
        if (table === 'all') bump((v) => v + 1)
        else update((prev) => ({ ...prev, [table]: (prev[table] || 0) + 1 }))
      }),
    [uid, sound],
  )
  useEffect(() => {
    let active = true
    widgets()
      .then((w) => active && populate(w))
      .catch(fail)
    return () => {
      active = false
    }
  }, [revision, uid])
  // One stable context value per change, so widgets do not re-render on unrelated updates.
  const context = useMemo(
    () => ({
      categories,
      me,
      uid,
      route,
      revision,
      widgets: data,
      events,
      theme,
      sound,
      look,
      fx,
      setLook,
      toast,
      refresh: () => bump((x) => x + 1),
    }),
    [categories, me, uid, route.hash, revision, data, events, look, fx, sound],
  )
  return (
    <AppContext.Provider value={context}>
      <Paint />
      <Splash />
      <Trail />
      <Sky />
      <Bubbles />
      <a
        className="skip"
        href={to('home')}
        onClick={(e) => {
          e.preventDefault()
          document.querySelector('main').focus()
        }}
      >
        Skip to content
      </a>
      <div role="status" className={notice ? 'toast msn' : ''}>
        {notice && (
          <>
            <div className="toast-bar">
              <Art name="globe" size={16} /> AeroLagoon
            </div>
            <div className="toast-body">
              <Art name="buddy" size={40} />
              <p>{notice}</p>
            </div>
          </>
        )}
      </div>
      {callbackMessage && !hideCallback && (
        <div className={'callback' + (authCallback.error ? ' bad' : '')} role="alert">
          {callbackMessage}
          <button className="gel" onClick={() => hide(true)}>
            Dismiss
          </button>
        </div>
      )}
      <header
        onClick={(e) => {
          if (e.target.closest('a')) open(false)
          if (e.target.closest('a'))
            document.querySelectorAll('header details').forEach((d) => (d.open = false))
        }}
      >
        <nav>
          <a className="logo" href={to('home')}>
            <Art name="globe" size={50} />
            <span className="wordart">AeroLagoon</span>
          </a>
          <button
            className="mobile gel"
            aria-controls="links"
            aria-expanded={menu}
            aria-label="Menu"
            onClick={() => open(!menu)}
          >
            <Menu size={20} />
          </button>
          <div id="links" className={menu ? 'navlinks expanded' : 'navlinks'}>
            <a href={to('home')}>
              <House size={17} /> Home
            </a>
            <a href={to('forums')}>
              <MessagesSquare size={17} /> Forums
            </a>
            <a href={to('members')}>
              <Users size={17} /> Members
            </a>
            <a href={to('games')}>
              <Gamepad2 size={17} /> Games
            </a>
            <a href={to('search')}>
              <Search size={17} /> Search
            </a>
            <span className="spacer" />
            {me ? (
              <>
                <a href={to('messages')}>Messages</a>
                <BellMenu />
                {staff(me) && <a href={to('admin')}>Staff</a>}
                <details>
                  <summary>My lagoon</summary>
                  <div className="dropdown">
                    <Person user={me} />
                    <a href={to('saved')}>Bookmarks</a>
                    <a href={to('following')}>Following</a>
                    <a href={to('unread')}>Unread discussions</a>
                  </div>
                </details>
                <button
                  className="gel"
                  onClick={() =>
                    logout()
                      .then(() => go('home'))
                      .catch(fail)
                  }
                >
                  Log out
                </button>
              </>
            ) : (
              <>
                <a href={to('login')}>Log in</a>
                <a href={to('register')} className="gel lime">
                  Join
                </a>
              </>
            )}
          </div>
          <Options />
        </nav>
      </header>
      <Ticker />
      {!me && uid === null && <GuestBar route={name} />}
      {me?.ban && <BanNotice ban={me.ban} />}
      <main tabIndex="-1">
        {name === 'home' && (
          <div className="welcome">
            <Lagoon />
            <div className="intro">
              <h1>Welcome to AeroLagoon!</h1>
              <p>{data?.site.tagline}</p>
              {uid === null && (
                <p className="guest-note">
                  Aero Lagoon is a small, new forum run by real people. Read everything as a guest,
                  or join for free to post, react and chat.
                </p>
              )}
              <Stats />
              {uid === null ? (
                <a className="gel lime" href={to('register')}>
                  Join AeroLagoon
                </a>
              ) : (
                me && (
                  <p>
                    Welcome back, {me.username}. <a href={to('unread')}>See what is new</a>
                  </p>
                )
              )}
            </div>
          </div>
        )}
        <div className="layout">
          <Left />
          <div className="center" key={route.hash + uid}>
            <Boundary>
              <React.Suspense fallback={<p role="status">Opening…</p>}>
                {!online ? (
                  <Problem code="offline" />
                ) : error ? (
                  <Problem code="500" />
                ) : !categories ? (
                  <Feedback state={{ error }} />
                ) : [
                    'messages',
                    'compose',
                    'notifications',
                    'saved',
                    'following',
                    'unread',
                  ].includes(name) && !me ? (
                  <Auth gate />
                ) : ['messages', 'compose', 'notifications'].includes(name) ? (
                  <Community />
                ) : name === 'login' || name === 'register' ? (
                  <Auth register={name === 'register'} />
                ) : name === 'forgot' ? (
                  <Forgot />
                ) : name === 'reset' ? (
                  <Reset />
                ) : LEGAL_PAGES.includes(name) ? (
                  <Legal name={name} />
                ) : name === 'admin' ? (
                  <React.Suspense fallback="Opening dashboard…">
                    <Admin />
                  </React.Suspense>
                ) : name === 'members' || name === 'member' ? (
                  <Members />
                ) : [
                    'search',
                    'board',
                    'thread',
                    'post',
                    'saved',
                    'following',
                    'latest',
                    'unread',
                  ].includes(name) ? (
                  <React.Suspense fallback={<p>Opening discussion…</p>}>
                    <Forum name={name} />
                  </React.Suspense>
                ) : ['home', 'forums'].includes(name) ? (
                  <Home />
                ) : name === 'games' || name === 'game' ? (
                  <Games />
                ) : (
                  <Problem code="404" />
                )}
              </React.Suspense>
            </Boundary>
          </div>
          <Right />
        </div>
      </main>
      <Footer />
    </AppContext.Provider>
  )
}
// Another site could load this page in an invisible frame and trick people into clicking
// (clickjacking). GitHub Pages cannot send X-Frame-Options or a frame-ancestors header, and a
// meta CSP ignores frame-ancestors, so the app refuses to start inside a frame and offers a link.
if (window.top !== window.self) {
  const link = Object.assign(document.createElement('a'), {
    href: location.href,
    target: '_blank',
    rel: 'noopener',
    textContent: 'Open AeroLagoon in its own tab',
  })
  document.getElementById('root').replaceChildren(link)
} else createRoot(document.getElementById('root')).render(<App />)
