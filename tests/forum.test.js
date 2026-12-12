import { it, expect } from 'vitest'
import { member, ok, create, unique } from './helpers'
import { client } from '../scripts/test-project.mjs'
it('isolates edits and deletion, persists literal text, reactions, search and reading state', async () => {
  const [{ db: a }, { db: b }] = await Promise.all([member(), member()])
  const term = unique(),
    text = `${term} ' OR '1'='1; <script>alert(1)</script>`
  const tid = await create(a, text)
  const first = await ok(b.from('entries').select().eq('thread_id', tid).single())
  expect(first.body).toBe(text)
  const pid = first.id
  for (const db of [client(), b])
    for (const content of [null, 'overwrite'])
      expect(!!(await db.rpc('change_post', { pid, content })).error).toBe(true)
  expect(!!(await b.from('posts').delete().eq('id', pid)).error).toBe(true)
  expect(!!(await client().rpc('reply', { tid, content: 'invalid' })).error).toBe(true)
  const second = await ok(b.rpc('reply', { tid, content: 'Hello', quoted: pid }))
  await ok(b.rpc('change_post', { pid: second, content: 'Changed' }))
  const post = () => ok(client().from('entries').select().eq('id', pid).single())
  expect((await ok(a.from('entries').select().eq('id', second).single())).body).toBe('Changed')
  for (const choice of ['heart', 'heart', 'star', null]) {
    await ok(b.rpc('react', { pid, choice }))
    expect((await post()).counts).toEqual(choice ? { [choice]: 1 } : null)
  }
  for (const action of ['view', 'view', 'follow', 'save'])
    await ok(b.rpc('tag_thread', { tid, action }))
  expect(
    await ok(b.from('discussions').select('views,saved,following,unread').eq('id', tid).single()),
  ).toEqual({ views: 1, saved: true, following: true, unread: false })
  expect((await ok(client().rpc('search_forum', { term })))[0].target).toBe(`post/${pid}`)
  await ok(b.rpc('change_post', { pid: second }))
  await ok(a.rpc('change_post', { pid }))
  expect(await ok(b.from('entries').select().eq('thread_id', tid))).toHaveLength(0)
}, 45000)
