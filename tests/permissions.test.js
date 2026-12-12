import { it, expect } from 'vitest'
import { member, create, ok, unique } from './helpers'
import { client, admin } from '../scripts/test-project.mjs'
it('enforces roles, moderation, bans, reports, audit and rate limits', async () => {
  const [a, b, m, owner] = await Promise.all([
    member(),
    member(),
    member('moderator'),
    member('admin'),
  ])
  const tid = await create(a.db)
  const mod = (db, action, target, detail = '') =>
    db.rpc('moderate', { action, target: String(target), detail })
  const blocked = async (req) => expect(!!(await req).error).toBe(true)
  for (const db of [client(), b.db]) {
    await blocked(mod(db, 'promote', b.id))
    await blocked(mod(db, 'lock', tid))
    await blocked(
      db.rpc('manage', {
        action: 'create category',
        fields: { name: 'Forbidden', description: 'blocked', icon: 'drop' },
      }),
    )
  }
  await blocked(mod(m.db, 'ban', owner.id, 'Invalid'))
  await blocked(mod(m.db, 'promote', b.id))
  const fields = { name: unique(), description: 'Test directory', icon: 'drop' }
  const manage = (action, item, fields) => owner.db.rpc('manage', { action, item, fields })
  await ok(manage('create category', null, fields))
  const category = await ok(a.db.from('categories').select('id').eq('name', fields.name).single())
  const board = { ...fields, category_id: category.id, staff_only: true }
  try {
    await ok(manage('create board', null, board))
    const { id } = await ok(a.db.from('boards').select('id').eq('name', fields.name).single())
    await blocked(
      a.db.rpc('new_thread', { board: id, subject: 'Not allowed', summary: '', content: 'Test' }),
    )
    await ok(manage('edit board', id, { ...board, description: 'Edited' }))
    expect(
      (await ok(a.db.from('boards').select('description').eq('id', id).single())).description,
    ).toBe('Edited')
  } finally {
    const created = await ok(owner.db.from('boards').select('id').eq('category_id', category.id))
    for (const b of created) await ok(manage('remove board', b.id))
    await ok(manage('remove category', category.id))
  }
  await ok(mod(owner.db, 'promote', b.id))
  await ok(mod(owner.db, 'demote', b.id))
  await ok(mod(m.db, 'lock', tid))
  await blocked(b.db.rpc('reply', { tid, content: 'Locked' }))
  await ok(mod(m.db, 'unlock', tid))
  await ok(mod(m.db, 'pin', tid))
  await ok(mod(m.db, 'move', tid, '3'))
  expect(
    await ok(a.db.from('discussions').select('board_id,pinned').eq('id', tid).single()),
  ).toEqual({ board_id: 3, pinned: true })
  const report = { kind: 'thread', target: String(tid), reason: 'Test report' }
  await ok(b.db.rpc('report', report))
  const { id } = await ok(m.db.from('reports').select('id').eq('reporter', b.id).single())
  await ok(mod(m.db, 'resolved', id, 'Reviewed'))
  expect(await ok(a.db.from('reports').select())).toHaveLength(0)
  await ok(mod(m.db, 'ban', b.id, 'Test ban'))
  for (const [name, params] of [
    ['reply', { tid, content: 'Test' }],
    ['shout', { content: 'test' }],
    ['send_message', { recipient: a.id, content: 'Test' }],
    ['new_thread', { board: 1, subject: 'Test', summary: '', content: 'Test' }],
    ['report', report],
    ['tag_thread', { tid, action: 'save' }],
    ['edit_profile', { p_bio: 'test', p_avatar: 'star', p_signature: '' }],
  ])
    expect((await b.db.rpc(name, params)).error?.code).toBe('42501')
  await ok(mod(m.db, 'unban', b.id))
  await ok(mod(m.db, 'delete thread', tid))
  expect(await ok(a.db.from('threads').select().eq('id', tid))).toHaveLength(0)
  expect(await ok(a.db.from('recycle_bin').select())).toHaveLength(0)
  await ok(mod(m.db, 'restore thread', tid))
  expect(
    (await ok(m.db.from('moderation_logs').select().eq('actor', m.id))).length,
  ).toBeGreaterThan(6)
  for (let i = 0; i < 8; i++) await ok(b.db.rpc('shout', { content: 'Rate check ' + i }))
  expect((await b.db.rpc('shout', { content: 'Over limit' })).error?.message).toMatch(/Rate limit/)
  await ok(admin.from('reports').delete().eq('id', id))
}, 60000)
