import { createClient } from '@supabase/supabase-js'
const storage = {
  getItem: (k) => sessionStorage.getItem(k) ?? localStorage.getItem(k),
  setItem(k, v) {
    // Keep the session in exactly one place so an old "remember me" copy cannot linger.
    const [keep, drop] =
      localStorage.getItem('remember') === 'yes'
        ? [localStorage, sessionStorage]
        : [sessionStorage, localStorage]
    drop.removeItem(k)
    keep.setItem(k, v)
  },
  removeItem(k) {
    localStorage.removeItem(k)
    sessionStorage.removeItem(k)
  },
}
export const db = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
  { auth: { storage } },
)
export async function get(request) {
  const { data, error } = await request
  if (error) throw error
  return data
}
export async function directory() {
  const [categories, boards] = await Promise.all([
    get(db.from('categories').select().order('id')),
    get(db.from('board_stats').select().order('id')),
  ])
  return categories.map((c) => ({ ...c, boards: boards.filter((b) => b.category_id === c.id) }))
}
