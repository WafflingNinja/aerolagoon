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
it('lets only the listed site origins read login responses in a browser', async () => {
  const login = handler('https://x.supabase.co', 's', 'k', ['https://wafflingninja.github.io'])
  const preflight = (origin) =>
    login(new Request('http://localhost', { method: 'OPTIONS', headers: { Origin: origin } }))
  const good = await preflight('https://wafflingninja.github.io')
  expect(good.headers.get('Access-Control-Allow-Origin')).toBe('https://wafflingninja.github.io')
  const bad = await preflight('https://evil.example')
  expect(bad.headers.get('Access-Control-Allow-Origin')).toBe(null)
  expect(bad.headers.get('Vary')).toBe('Origin')
})
it('sends the caller address to the login gate and passes its 429 on', async () => {
  const calls = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url, init) => {
      calls.push({ url, body: JSON.parse(init.body) })
      return Response.json({ code: 'PT429', message: 'Too many login attempts' }, { status: 429 })
    }),
  )
  const login = handler('https://x.supabase.co', 's', 'k')
  const response = await login(
    new Request('http://localhost', {
      method: 'POST',
      headers: { 'x-forwarded-for': '198.51.100.7, 10.0.0.1' },
      body: JSON.stringify({ username: 'Grace', password: 'pw' }),
    }),
  )
  expect(response.status).toBe(429)
  expect(await response.json()).toEqual({ error: 'Too many attempts' })
  expect(calls).toHaveLength(1)
  expect(calls[0].url).toBe('https://x.supabase.co/rest/v1/rpc/login_gate')
  expect(calls[0].body).toEqual({ handle: 'Grace', ip: '198.51.100.7' })
})
