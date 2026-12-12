import { it, expect } from 'vitest'
import { parseEnv } from 'node:util'
import { readFileSync } from 'node:fs'
import { member, ok, unique, password, track } from './helpers'
import { admin, client, query, url, key } from '../scripts/test-project.mjs'
import { handler } from '../supabase/functions/username-login/handler'
it('registers through Auth and creates a matching profile', async () => {
  const username = unique(),
    email =
      parseEnv(readFileSync('.env.test.local', 'utf8')).TEST_SIGNUP_EMAIL ||
      `success+${username}@simulator.amazonses.com`,
    pass = password()
  const signUp = () =>
    client().auth.signUp({ email, password: pass, options: { data: { username } } })
  const { user } = await ok(signUp())
  expect(
    (await ok(admin.from('profiles').select('username').eq('id', user.id).single())).username,
  ).toBe(username)
  track(user.id)
}, 30000)
it('rejects duplicate emails and case-insensitive usernames', async () => {
  const { email, username, pass } = await member()
  const dup = await admin.auth.admin.createUser({
    email,
    password: pass,
    email_confirm: true,
    user_metadata: { username: unique() },
  })
  expect(dup.error?.code).toBe('email_exists')
  const duplicateName = await admin.auth.admin.createUser({
    email: unique() + '@example.com',
    password: pass,
    user_metadata: { username: username.toLowerCase() },
    email_confirm: true,
  })
  expect(!!duplicateName.error).toBe(true)
}, 30000)
it('logs in, checks password hashing and role isolation, changes profile and signs out', async () => {
  const { db, id, email, pass, username } = await member()
  expect(!!(await client().auth.signInWithPassword({ email, password: password() })).error).toBe(
    true,
  )
  const hash = JSON.parse(
    query(`select encrypted_password like '$2%' as hashed from auth.users where id='${id}'`),
  ).rows[0]
  expect(hash.hashed).toBe(true)
  expect(!!(await db.from('profiles').update({ role: 'admin' }).eq('id', id)).error).toBe(true)
  expect(!!(await db.rpc('login_email', { handle: username })).error).toBe(true)
  await ok(db.rpc('edit_profile', { p_bio: 'Hello', p_signature: 'Wave', p_avatar: 'star' }))
  for (const status of ['Online', 'Busy', 'Away']) {
    await ok(db.rpc('preferences', { p_status: status, p_theme: 'Sunset', p_sound: true }))
    const publicStatus = await ok(
      client().from('presence').select('status').eq('user_id', id).single(),
    )
    expect(publicStatus.status).toBe(status)
  }
  await ok(db.rpc('preferences', { p_status: 'Appear Offline' }))
  expect(
    await ok(client().from('members').select('avatar,status,role').eq('id', id).single()),
  ).toEqual({ avatar: 'star', status: 'Offline', role: 'member' })
  const login = handler(
    url,
    parseEnv(readFileSync('.env.test.local', 'utf8')).SUPABASE_SERVICE_ROLE_KEY,
    key,
  )
  const call = (password) =>
    login(
      new Request('http://localhost', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      }),
    )
  expect((await call(password())).status).toBe(401)
  const res = await call(pass)
  expect(res.status).toBe(200)
  const tokens = await res.json()
  expect(Object.keys(tokens).sort()).toEqual(['access_token', 'refresh_token'])
  const second = client()
  await ok(second.auth.setSession(tokens))
  expect(await ok(second.from('user_settings').select('theme,sound').single())).toEqual({
    theme: 'Sunset',
    sound: true,
  })
  expect((await ok(second.auth.getUser())).user.id).toBe(id)
  await ok(db.auth.signOut())
  expect((await db.auth.getSession()).data.session === null).toBe(true)
  expect(
    !!(await client().auth.refreshSession({ refresh_token: tokens.refresh_token })).error,
  ).toBe(true)
}, 45000)
