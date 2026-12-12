import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { directory } from './api/client'
import { useRoute } from './router'
import { AppContext, Feedback } from './components/ui'
import { Paint, Art } from './assets/svg/Art'
import { Home } from './pages/Home'
import { Auth, Members } from './pages/Account'
import { watchAuth, account, logout, prefs } from './api/auth'
import { Person } from './components/ui'
import './styles/base.css'
import './styles/forum.css'
import { widgets, connect } from './api/community'
import { BellMenu, Community } from './pages/Community'
import {staff} from './components/Moderation'
const Admin=React.lazy(()=>import('./pages/Admin'))
import { Left, Right, Stats } from './components/Widgets'
import './styles/community.css'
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
  useEffect(() => watchAuth(identify), [])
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
  const { name } = route
  const [data, populate] = useState(),
    [events, update] = useState({})
  useEffect(
    () =>
      connect(uid, (table, type, row) => {
        if (table === 'all') bump((v) => v + 1)
        else update((prev) => ({ ...prev, [table]: (prev[table] || 0) + 1 }))
      }),
    [uid],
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
  return (
    <AppContext.Provider
      value={{
        categories,
        me,
        route,
        revision,
        widgets: data,
        events,
        refresh: () => bump((x) => x + 1),
      }}
    >
      <Paint />
      <div className="sky" />
      <header
        onClick={(e) => {
          if (e.target.closest('a'))
            document
              .querySelectorAll('header details')
              .forEach((d) => (d.open = false))
        }}
      >
        <nav>
          <a className="logo" href="#home">
            <Art name="globe" size={50} />
            AeroLagoon
          </a>
          <a href="#forums">Forums</a>
          <a href="#members">Members</a>
          <a href="#search">Search</a>
          <span className="spacer" />
          {me ? (
            <>
              <a href="#messages">Messages</a>
              <BellMenu />
              {staff(me)&&<a href="#admin">Staff</a>}
              <details>
                <summary>My lagoon</summary>
                <div className="dropdown">
                  <Person user={me} />
                  <a href="#saved">Bookmarks</a>
                  <a href="#following">Following</a>
                  <a href="#unread">Unread discussions</a>
                </div>
              </details>
              <button
                className="gel"
                onClick={() =>
                  logout()
                    .then(() => (location.hash = 'home'))
                    .catch(fail)
                }
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <a href="#login">Log in</a>
              <a href="#register" className="gel lime">
                Register
              </a>
            </>
          )}
        </nav>
      </header>
      <main tabIndex="-1">
        {name === 'home' && (
          <div className="welcome">
            <h1>Welcome to AeroLagoon!</h1>
            <p>{data?.site.tagline}</p>
            <Stats />
            {!me && (
              <a className="gel lime" href="#register">
                Join the lagoon
              </a>
            )}
          </div>
        )}
        <div className="layout">
          <Left />
          <div className="center" key={route.hash + uid}>
            {!categories || error ? (
              <Feedback state={{ error }} />
            ) : [
                'messages',
                'compose',
                'notifications',
                'saved',
                'following',
                'unread',
              ].includes(name) && !me ? (
              <Auth />
            ) : ['messages', 'compose', 'notifications'].includes(name) ? (
              <Community />
            ) : name === 'login' || name === 'register' ? (
              <Auth register={name === 'register'} />
            ) : name==='admin'? <React.Suspense fallback="Opening dashboard…"><Admin/></React.Suspense> : name === 'members' || name === 'member' ? (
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
            ) : (
              <Home />
            )}
          </div>
          <Right />
        </div>
      </main>
    </AppContext.Provider>
  )
}
createRoot(document.getElementById('root')).render(<App />)
