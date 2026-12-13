import { useState, useEffect } from 'react'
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
export function useRoute() {
  const [hash, set] = useState(location.hash)
  useEffect(() => {
    function change() {
      set(location.hash)
      scrollTo(0, 0)
      document.querySelector('main')?.focus({ preventScroll: true })
    }
    addEventListener('hashchange', change)
    return () => removeEventListener('hashchange', change)
  }, [])
  const [name, id, page] = (CALLBACK.test(hash) ? '' : hash.slice(1)).split('/')
  return { name: name || 'home', id, page: Math.max(1, parseInt(page) || 1), hash }
}
