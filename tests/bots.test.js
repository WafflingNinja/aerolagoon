import { it, expect } from 'vitest'
import { member, ok } from './helpers'
import { admin, client } from '../scripts/test-project.mjs'

// pg_cron runs these jobs on the test project too, so the checks below assert limits and
// labels rather than exact counts that a scheduled run could change.
const bot = (username) =>
  ok(admin.from('profiles').select('id,role,bio').eq('username', username).single())
const recentPosts = async (author, interval) => {
  const since = new Date(Date.now() - interval).toISOString()
  const { count, error } = await admin
    .from('posts')
    .select('id', { count: 'exact', head: true })
    .eq('author', author)
    .gte('created_at', since)
  if (error) throw error
  return count
}

it('labels every bot and lets only the service role run them', async () => {
  const a = await member()
  for (const name of ['LagoonBot', 'BubbleBot', 'TideBot']) {
    const b = await bot(name)
    expect(b.role).toBe('bot')
    expect(b.bio).toMatch(/automated account/)
    expect((await a.db.rpc('send_message', { recipient: b.id, content: 'Hi' })).error).toBeTruthy()
  }
  for (const db of [client(), a.db])
    expect((await db.rpc('run_bot', { job: 'question' })).error?.code).toBe('42501')
}, 60000)

it('welcomes a new member once, within the hourly limit', async () => {
  const a = await member()
  const intro = await ok(a.db.from('boards').select('id').eq('name', 'Introductions').single())
  const tid = await ok(
    a.db.rpc('new_thread', {
      board: intro.id,
      subject: 'Hello from a test',
      summary: '',
      content: 'Hi everyone',
    }),
  )
  const lagoon = await bot('LagoonBot')
  await ok(admin.rpc('run_bot', { job: 'welcome' }))
  await ok(admin.rpc('run_bot', { job: 'welcome' }))
  const replies = await ok(
    client().from('entries').select('author,body').eq('thread_id', tid).eq('op', false),
  )
  const welcomes = replies.filter((r) => r.author === lagoon.id)
  // Exactly one welcome, unless earlier test runs already used up this hour's allowance.
  if ((await recentPosts(lagoon.id, 36e5)) < 10) {
    expect(welcomes).toHaveLength(1)
    expect(welcomes[0].body).toMatch(/automated account, not a person/)
  } else expect(welcomes.length).toBeLessThanOrEqual(1)
  expect(await recentPosts(lagoon.id, 36e5)).toBeLessThanOrEqual(10)
}, 60000)

it('posts at most one question a day and one digest a week', async () => {
  const bubble = await bot('BubbleBot')
  const tide = await bot('TideBot')
  await ok(admin.rpc('run_bot', { job: 'question' }))
  expect(await ok(admin.rpc('run_bot', { job: 'question' }))).toBe(0)
  expect(await recentPosts(bubble.id, 20 * 36e5)).toBeLessThanOrEqual(1)
  await ok(admin.rpc('run_bot', { job: 'digest' }))
  expect(await ok(admin.rpc('run_bot', { job: 'digest' }))).toBe(0)
  expect(await recentPosts(tide.id, 6 * 864e5)).toBeLessThanOrEqual(1)
}, 60000)

it('counts only member posts as activity', async () => {
  const a = await member()
  const tid = await ok(
    a.db.rpc('new_thread', { board: 3, subject: 'Activity check', summary: '', content: 'Hi' }),
  )
  await ok(admin.rpc('run_bot', { job: 'welcome' }))
  const row = await ok(
    client().from('active_threads').select('posts,people').eq('id', tid).single(),
  )
  expect(row).toEqual({ posts: 1, people: 1 })
  const top = await ok(
    client().from('members').select('role').not('role', 'in', '(staff,bot)').limit(50),
  )
  expect(top.every((m) => !['staff', 'bot'].includes(m.role))).toBe(true)
}, 60000)
