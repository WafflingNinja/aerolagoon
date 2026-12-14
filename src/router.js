import { useState, useEffect } from 'react'
// Pages have normal addresses under the site's base, such as /aerolagoon/thread/12, so search
// engines can index each discussion. GitHub Pages answers unknown paths with 404.html, a copy of
// the app, and the build writes a real page for every board and thread (scripts/prerender.mjs).
export const BASE = import.meta.env.BASE_URL || '/'
// Email links (confirmation, password reset) return as #access_token=... or #error=...
// These are not routes. Read them once, before the auth client removes them.
const CALLBACK = /^#(access_token|refresh_token|error|error_code|error_description|type)=/
const params = new URLSearchParams(CALLBACK.test(location.hash) ? location.hash.slice(1) : '')
export const authCallback = params.size
  ? {
      error: params.get('error_description')?.replaceAll('+', ' ') || params.get('error') || '',
      type: params.get('type') || '',
    }
  : null
// The address of a route, such as to('thread/12'). A leading # is accepted.
export const to = (route = '') => BASE + String(route).replace(/^[#/]+/, '')
const current = () =>
  location.pathname.startsWith(BASE) ? location.pathname.slice(BASE.length).replace(/\/$/, '') : ''
export function go(route, replace) {
  history[replace ? 'replaceState' : 'pushState'](null, '', to(route))
  dispatchEvent(new Event('navigate'))
}
// Links shared before the switch looked like /aerolagoon/#thread/12. Keep them working.
if (/^#[a-z]/.test(location.hash) && !CALLBACK.test(location.hash))
  history.replaceState(null, '', to(location.hash))
// A route written into the hash later, by an old link or a script, moves to its address too.
addEventListener('hashchange', () => {
  if (/^#[a-z]/.test(location.hash) && !CALLBACK.test(location.hash)) go(location.hash, true)
})
// Same-site links change the page without a reload. Modified clicks and new tabs keep the
// browser's own behaviour.
addEventListener('click', (e) => {
  const a = e.target instanceof Element && e.target.closest('a[href]')
  if (
    !a ||
    e.defaultPrevented ||
    e.button ||
    e.metaKey ||
    e.ctrlKey ||
    e.shiftKey ||
    e.altKey ||
    (a.target && a.target !== '_self') ||
    a.hasAttribute('download') ||
    a.origin !== location.origin ||
    !a.pathname.startsWith(BASE)
  )
    return
  e.preventDefault()
  if (a.pathname + a.search !== location.pathname + location.search) {
    history.pushState(null, '', a.href)
    dispatchEvent(new Event('navigate'))
  } else if (a.hash) document.getElementById(a.hash.slice(1))?.scrollIntoView()
})
export function useRoute() {
  const [path, set] = useState(current)
  useEffect(() => {
    function change() {
      set(current())
      scrollTo(0, 0)
      document.querySelector('main')?.focus({ preventScroll: true })
    }
    addEventListener('navigate', change)
    addEventListener('popstate', change)
    return () => {
      removeEventListener('navigate', change)
      removeEventListener('popstate', change)
    }
  }, [])
  const [name, id, page] = path.split('/')
  // hash stays the name for the whole route, which components use as a key.
  return { name: name || 'home', id, page: Math.max(1, parseInt(page) || 1), hash: path }
}
