import { admin, client } from '../scripts/test-project.mjs'
import { randomUUID } from 'node:crypto'
import { afterAll } from 'vitest'
export const unique = () => `Test${randomUUID().replaceAll('-', '').slice(0, 14)}`
export const password = () => `Zx5!${randomUUID()}`
export const ok = async (request) => {
  const { data, error } = await request
  if (error)
    throw Error(
      `${error.code || error.status}: ${error.message.replace(/[\w.-]+@\S+/g, '[email]')}`,
    )
  return data
}
const ids = []
export const track = (id) => ids.push(id)
export async function member(role = 'member') {
  const username = unique(),
    email = username + '@example.com',
    pass = password()
  const { user } = await ok(
    admin.auth.admin.createUser({
      email,
      password: pass,
      email_confirm: true,
      user_metadata: { username },
    }),
  )
  track(user.id)
  // New accounts cannot post for their first 30 minutes (20261218000200_newcomer_limits.sql), so
  // test members are made to look a month old. tests/sql/newcomer_limits.sql covers the limits.
  await ok(
    admin
      .from('profiles')
      .update({ created_at: new Date(Date.now() - 30 * 864e5).toISOString() })
      .eq('id', user.id),
  )
  if (role !== 'member') await ok(admin.from('profiles').update({ role }).eq('id', user.id))
  const db = client()
  await ok(db.auth.signInWithPassword({ email, password: pass }))
  return { db, id: user.id, username, email, pass }
}
afterAll(async () => {
  if (!ids.length) return
  await ok(admin.from('reports').delete().in('reporter', ids))
  await ok(admin.from('threads').delete().in('author', ids))
  await ok(admin.from('shouts').delete().in('author', ids))
  const rooms = await ok(
    admin.from('conversation_members').select('conversation_id').in('user_id', ids),
  )
  if (rooms.length)
    await ok(
      admin
        .from('conversations')
        .delete()
        .in(
          'id',
          rooms.map((r) => r.conversation_id),
        ),
    )
  for (const id of ids) await ok(admin.auth.admin.deleteUser(id))
}, 60000)
export const create = (db, content = 'Hello lagoon') =>
  ok(db.rpc('new_thread', { board: 1, subject: unique(), summary: 'A discussion', content }))
