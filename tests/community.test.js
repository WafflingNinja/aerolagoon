import { it, expect } from 'vitest'
import { member, create, ok, unique } from './helpers'
it('delivers realtime updates between two accounts and keeps messages private from a third', async () => {
  const [a, b, c] = await Promise.all([member(), member(), member('moderator')])
  const text = unique()
  await a.db.realtime.setAuth((await a.db.auth.getSession()).data.session.access_token)
  const events = []
  const channel = a.db
    .channel(text)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'shouts' }, (e) => {
      if (e.new.body === text) events.push('shout')
    })
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (e) => {
      if (e.new.body === text) events.push('message')
    })
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications' }, (e) => {
      if (e.new.user_id === a.id) events.push('notification')
    })
  try {
    await new Promise((resolve, reject) =>
      channel.subscribe((s) => {
        if (s === 'SUBSCRIBED') resolve()
        if (['CHANNEL_ERROR', 'TIMED_OUT'].includes(s)) reject(Error(s))
      }),
    )
    const tid = await create(a.db)
    const { id: pid } = await ok(b.db.from('entries').select().eq('thread_id', tid).single())
    await ok(b.db.rpc('reply', { tid, content: text, quoted: pid }))
    await ok(b.db.rpc('react', { pid, choice: 'star' }))
    for (const { db } of [a, b])
      expect(
        (await ok(db.from('entries').select('counts').eq('id', pid).single())).counts.star,
      ).toBe(1)
    const cid = await ok(a.db.rpc('send_message', { recipient: b.id, content: 'Hello' }))
    expect(await ok(b.db.rpc('send_message', { recipient: a.id, content: text }))).toBe(cid)
    for (const { db } of [a, b])
      expect(await ok(db.from('messages').select().eq('conversation_id', cid))).toHaveLength(2)
    expect(await ok(c.db.from('messages').select().eq('conversation_id', cid))).toHaveLength(0)
    expect(await ok(c.db.from('inbox').select().eq('id', cid))).toHaveLength(0)
    await ok(b.db.rpc('shout', { content: text }))
    for (const { db } of [a, b])
      expect(await ok(db.from('shouts').select().eq('body', text))).toHaveLength(1)
    await expect
      .poll(() => events, { timeout: 12000 })
      .toEqual(expect.arrayContaining(['notification', 'message', 'shout']))
    const notes = await ok(a.db.from('notifications').select().eq('user_id', a.id))
    expect(notes).toHaveLength(3)
    expect(notes.some((n) => n.label.includes('quoted'))).toBe(true)
    await ok(a.db.rpc('inbox_action', { action: 'hide', item: cid }))
    expect(await ok(a.db.from('messages').select().eq('conversation_id', cid))).toHaveLength(0)
    expect(await ok(b.db.from('messages').select().eq('conversation_id', cid))).toHaveLength(2)
  } finally {
    await a.db.removeChannel(channel)
  }
}, 50000)
