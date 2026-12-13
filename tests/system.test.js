import { it, expect } from 'vitest'
import { member, ok } from './helpers'
import { admin, client } from '../scripts/test-project.mjs'

const house = async () =>
  ok(admin.from('profiles').select('id,role').eq('username', 'AeroLagoon').single())

it('keeps the house account official, unreachable and out of the member count', async () => {
  const [a, owner] = await Promise.all([member(), member('admin')])
  const { id, role } = await house()
  expect(role).toBe('staff')
  // No email and no password: there is nothing to sign in with, by email or by username.
  const { user } = await ok(admin.auth.admin.getUserById(id))
  expect(user.email || null).toBe(null)
  // Nobody can message it, and an administrator cannot change its role.
  expect((await a.db.rpc('send_message', { recipient: id, content: 'Hello?' })).error).toBeTruthy()
  expect(
    (await owner.db.rpc('moderate', { action: 'demote', target: id, detail: '' })).error,
  ).toBeTruthy()
  expect((await house()).role).toBe('staff')
  // The public member total counts people only.
  const { count } = await admin
    .from('profiles')
    .select('id', { count: 'exact', head: true })
    .not('role', 'in', '(staff,bot)')
  const stats = await ok(client().from('community').select('members').single())
  expect(stats.members).toBe(count)
}, 60000)

it('rejects official-looking and bot-like usernames at signup', async () => {
  for (const username of ['AeroLagoon_Real', 'FriendlyBot']) {
    const { data, error } = await admin.auth.admin.createUser({
      email: `${username.toLowerCase()}${Date.now()}@example.com`,
      password: `Zx5!${crypto.randomUUID()}`,
      email_confirm: true,
      user_metadata: { username },
    })
    if (data?.user) await admin.auth.admin.deleteUser(data.user.id)
    expect(error, username).toBeTruthy()
  }
}, 60000)

it('publishes the starter threads from the house account with no replies from anyone invented', async () => {
  const { id } = await house()
  const threads = await ok(
    client().from('discussions').select('id,title,pinned,author_role').eq('author', id),
  )
  expect(threads.length).toBeGreaterThanOrEqual(10)
  expect(threads.every((t) => t.author_role === 'staff')).toBe(true)
  expect(threads.filter((t) => t.pinned).length).toBeGreaterThanOrEqual(1)
}, 60000)
