import { db, get } from './client'
import { rpc, slice } from './forum'
import { go } from '../router'
export function connect(uid, receive) {
  let joined = false,
    disposed = false
  const channel = db.channel('lagoon-' + crypto.randomUUID())
  for (const table of uid ? ['messages', 'notifications', 'shouts', 'reactions'] : ['shouts'])
    channel.on('postgres_changes', { event: '*', schema: 'public', table }, (e) =>
      receive(table, e.eventType, e.new),
    )
  async function subscribe() {
    const {
      data: { session },
    } = await db.auth.getSession()
    if (disposed) return
    await db.realtime.setAuth(session?.access_token || null)
    if (disposed) return
    channel.subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        if (joined) receive('all')
        joined = true
      }
    })
  }
  subscribe().catch(() => receive('offline'))
  const sync = () => {
    if (!document.hidden) receive('all')
  }
  const timer = setInterval(sync, 60000)
  document.addEventListener('visibilitychange', sync)
  return () => {
    disposed = true
    clearInterval(timer)
    document.removeEventListener('visibilitychange', sync)
    db.removeChannel(channel)
  }
}
export async function widgets() {
  const requests = [
    db.from('site_settings').select().single(),
    db.from('community').select().single(),
    db.from('members').select().neq('status', 'Offline').limit(12),
    db
      .from('members')
      .select()
      .not('role', 'in', '(staff,bot)')
      .gt('posts', 0)
      .order('posts', { ascending: false })
      .limit(4),
    db.from('discussions').select().order('last_post_at', { ascending: false }).limit(5),
    db.from('discussions').select().eq('board_id', 2).order('id', { ascending: false }).limit(3),
    db
      .from('entries')
      .select('id,title,member,created_at')
      .order('id', { ascending: false })
      .limit(4),
    db
      .from('members')
      .select()
      .not('role', 'in', '(staff,bot)')
      .order('created_at', { ascending: false })
      .limit(5),
    db
      .from('active_threads')
      .select()
      .order('posts', { ascending: false })
      .order('last_post_at', { ascending: false })
      .limit(5),
  ]
  const [site, stats, online, top, latest, news, activity, newest, active] = await Promise.all(
    requests.map(get),
  )
  return { site, stats, online, top, latest, news, activity, newest, active }
}
export const shouts = (page) =>
  slice(db.from('shout_history').select().order('id', { ascending: false }), page, 6)
export const notices = (page) =>
  slice(
    db
      .from('notifications')
      .select('*,profiles!notifications_actor_fkey(username,role)')
      .order('id', { ascending: false }),
    page,
  )
export async function unread() {
  const { error, count } = await db
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .is('read_at', null)
  if (error) throw error
  return count
}
export const mark = (action, item) => rpc('inbox_action', { action, item })
export async function mail(id, page, me) {
  if (id === 'sent')
    return slice(
      db.from('messages').select().eq('sender', me).order('id', { ascending: false }),
      page,
    )
  if (!id || id === 'inbox')
    return slice(db.from('inbox').select().order('created_at', { ascending: false }), page)
  const [room, messages] = await Promise.all([
    get(db.from('inbox').select().eq('id', id).maybeSingle()),
    slice(
      db.from('messages').select().eq('conversation_id', id).order('id', { ascending: false }),
      page,
    ),
  ])
  if (room?.unread) await mark('read', id)
  return { room, messages }
}
export async function send({ username, content }) {
  if (!/^\w{3,24}$/.test(username)) throw Error('Enter a valid username.')
  const user = await get(
    db
      .from('profiles')
      .select('id')
      .ilike('username', username.replaceAll('_', '\\_'))
      .maybeSingle(),
  )
  if (!user) throw Error('Member not found.')
  const id = await rpc('send_message', { recipient: user.id, content })
  go('messages/' + id)
}
