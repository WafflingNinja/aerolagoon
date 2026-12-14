// Runs against the aerolagoon-test project, like the other database tests. Needs .env.local.
import { it, expect } from 'vitest'
import { member, ok } from './helpers'

it('saves only valid look settings, for the member alone', async () => {
  const a = await member()
  await ok(
    a.db.rpc('save_look', {
      p_look: { theme: 'Night', accent: 'pink', size: 'huge', evil: '<script>', cursors: false },
    }),
  )
  const rows = await ok(a.db.from('user_settings').select('look,theme'))
  expect(rows).toEqual([
    { look: { theme: 'Night', accent: 'pink', cursors: false }, theme: 'Night' },
  ])
  expect((await a.db.rpc('save_look', { p_look: [1, 2] })).error).toBeTruthy()
  expect(
    (await a.db.from('user_settings').update({ look: {} }).eq('user_id', a.id)).error,
  ).toBeTruthy()
})

it('times rounds on the server and refuses impossible scores', async () => {
  const a = await member()
  const round = await ok(a.db.rpc('start_game', { p_game: 'glide' }))
  // A fresh round cannot already be worth thousands of points.
  const early = await a.db.rpc('submit_score', { p_session: round, p_score: 5000 })
  expect(early.error?.message).toMatch(/not possible/)
  await new Promise((r) => setTimeout(r, 1500))
  const saved = await ok(a.db.rpc('submit_score', { p_session: round, p_score: 50 }))
  expect(saved.best).toBe(50)
  const again = await a.db.rpc('submit_score', { p_session: round, p_score: 50 })
  expect(again.error?.message).toMatch(/already saved/)
  // Scores cannot be written or read around the functions.
  const direct = await a.db
    .from('game_scores')
    .insert({ user_id: a.id, game: 'pop', score: 4000, duration_ms: 30000 })
  expect(direct.error).toBeTruthy()
  expect((await a.db.from('game_sessions').select()).error).toBeTruthy()
  const board = await ok(a.db.from('game_leaderboard').select('username,score').eq('user_id', a.id))
  expect(board).toEqual([{ username: a.username, score: 50 }])
  expect((await a.db.rpc('start_game', { p_game: 'chess' })).error).toBeTruthy()
}, 20000)

it('stores profile decoration safely and checks unlocks', async () => {
  const a = await member(),
    b = await member()
  const args = (more) => ({
    p_banner: 'night',
    p_accent: 'violet',
    p_mood: '  <b>hi</b>\u0007 ',
    p_sections: ['games', 'about'],
    p_showcase: 'pop',
    ...more,
  })
  await ok(a.db.rpc('edit_profile_style', args()))
  const seen = await ok(b.db.from('profile_styles').select('mood,sections').eq('user_id', a.id))
  expect(seen).toEqual([{ mood: '<b>hi</b>', sections: ['games', 'about'] }])
  for (const bad of [
    { p_banner: 'golden' },
    { p_accent: 'red; background:url(x)' },
    { p_mood: 'x'.repeat(81) },
    { p_sections: ['about', 'about'] },
    { p_sections: ['secret'] },
  ])
    expect(
      (await a.db.rpc('edit_profile_style', args(bad))).error,
      JSON.stringify(bad),
    ).toBeTruthy()
  // B cannot change A's decoration directly.
  const write = await b.db.from('profile_styles').update({ mood: 'hacked' }).eq('user_id', a.id)
  expect(write.error).toBeTruthy()
})
