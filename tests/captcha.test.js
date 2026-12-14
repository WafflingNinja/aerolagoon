import { it, expect, vi, afterEach } from 'vitest'
import { captchaToken } from '../src/lib/captcha'
import { handler } from '../supabase/functions/username-login/handler'
afterEach(() => vi.unstubAllGlobals())
it('reads the Turnstile token only when a site key is configured', () => {
  expect(captchaToken({}, '')).toBe(undefined)
  expect(captchaToken({ 'cf-turnstile-response': 'abc' }, 'site-key')).toBe('abc')
  expect(() => captchaToken({}, 'site-key')).toThrow('security check')
})
it('passes the CAPTCHA token from username login on to Auth', async () => {
  const calls = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url, init) => {
      calls.push({ url, body: JSON.parse(init.body) })
      return url.includes('/rpc/')
        ? Response.json('member@example.com')
        : Response.json({ access_token: 'a', refresh_token: 'r' })
    }),
  )
  const login = handler('https://x.supabase.co', 'sb_secret_test', 'sb_publishable_test')
  const call = (body) =>
    login(new Request('http://localhost', { method: 'POST', body: JSON.stringify(body) }))
  expect((await call({ username: 'Grace', password: 'pw', captcha: 'token-1' })).status).toBe(200)
  expect(calls[1].body.gotrue_meta_security).toEqual({ captcha_token: 'token-1' })
  expect((await call({ username: 'Grace', password: 'pw' })).status).toBe(200)
  expect(calls[3].body.gotrue_meta_security).toBe(undefined)
  expect((await call({ username: 'Grace', password: 'pw', captcha: 42 })).status).toBe(401)
})
