import { useState, useEffect } from 'react'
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
  const [name, id, page] = hash.slice(1).split('/')
  return { name: name || 'home', id, page: Math.max(1, parseInt(page) || 1), hash }
}
