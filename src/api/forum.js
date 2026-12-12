import { db, get } from './client'
export const rpc = (name, args) => get(db.rpc(name, args))
export const slice = (request, page, n = 15) => get(request.range((page - 1) * n, page * n))
export const discussions = (name, id, page) => {
  let q = db.from('discussions').select()
  if (name === 'board') q = q.eq('board_id', id).order('pinned', { ascending: false })
  else if (['saved', 'following', 'unread'].includes(name)) q = q.eq(name, true)
  return slice(q.order('last_post_at', { ascending: false }).order('id'), page)
}
export async function thread(id, page, linked, user) {
  if (linked) {
    const entry = await get(db.from('entries').select('thread_id').eq('id', id).maybeSingle())
    if (!entry) return null
    const { count, error } = await db
      .from('posts')
      .select('id', { head: true, count: 'exact' })
      .eq('thread_id', entry.thread_id)
      .lte('id', id)
    if (error) throw error
    page = Math.ceil(count / 10)
    id = entry.thread_id
  }
  const [discussion, posts] = await Promise.all([
    get(db.from('discussions').select().eq('id', id).maybeSingle()),
    slice(db.from('entries').select().eq('thread_id', id).order('id'), page, 10),
  ])
  if (!discussion) return null
  if (user) await rpc('tag_thread', { tid: id, action: 'view' }).catch(() => {})
  return { discussion, posts, page }
}
export const activity = (id) =>
  get(
    db
      .from('entries')
      .select('id,op,title,created_at')
      .eq('author', id)
      .order('id', { ascending: false })
      .limit(12),
  )
