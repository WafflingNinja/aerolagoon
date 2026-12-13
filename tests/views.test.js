import { it, expect } from 'vitest'
import { member } from './helpers'
import { client } from '../scripts/test-project.mjs'
// Views run with the owner's rights and skip RLS, so they must stay read-only for API roles.
it('rejects writes through views for anonymous and signed-in callers', async () => {
  const victim = await member()
  const attacker = await member()
  for (const db of [client(), attacker.db]) {
    const writes = [
      db.from('shout_history').insert({ author: victim.id, body: 'Forged shout' }),
      db.from('board_stats').update({ staff_only: false }).eq('id', 2),
      db.from('presence').delete().eq('user_id', victim.id),
      db.from('members').update({ role: 'admin' }).eq('id', attacker.id),
    ]
    for (const write of writes) expect((await write).error?.code).toBe('42501')
  }
  const { data } = await attacker.db.from('presence').select('user_id').eq('user_id', victim.id)
  expect(data).toHaveLength(1)
}, 60000)
