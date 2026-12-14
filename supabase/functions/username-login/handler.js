// origins: the web pages allowed to call this function from a browser. Any other page gets no
// Access-Control-Allow-Origin header, so the browser keeps the response from it.
export function handler(url, secret, key, origins = []) {
  const base = {
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
    'Cache-Control': 'no-store',
    Vary: 'Origin',
  }
  return async (req) => {
    const origin = req.headers.get('Origin'),
      cors = origins.includes(origin) ? { ...base, 'Access-Control-Allow-Origin': origin } : base,
      denied = () => Response.json({ error: 'Invalid login' }, { status: 401, headers: cors }),
      busy = () => Response.json({ error: 'Too many attempts' }, { status: 429, headers: cors })
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors })
    try {
      if (req.method !== 'POST') return denied()
      const { username, password, captcha } = await req.json()
      if (
        typeof username !== 'string' ||
        !/^\w{3,24}$/.test(username) ||
        typeof password !== 'string' ||
        password.length > 256 ||
        (captcha !== undefined && (typeof captcha !== 'string' || captcha.length > 4096))
      )
        return denied()
      // login_gate records the attempt and answers 429 after too many for this username or
      // address (see 20261217000100_login_throttle.sql). Supabase puts the caller's address
      // first in x-forwarded-for.
      const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim().slice(0, 64) || null
      const response = await fetch(`${url}/rest/v1/rpc/login_gate`, {
        method: 'POST',
        headers: {
          apikey: secret,
          'Content-Type': 'application/json',
          ...(secret.startsWith('ey') ? { Authorization: `Bearer ${secret}` } : {}),
        },
        body: JSON.stringify({ handle: username, ip }),
      })
      if (response.status === 429) return busy()
      if (!response.ok) return denied()
      const email = await response.json()
      const auth = await fetch(`${url}/auth/v1/token?grant_type=password`, {
        method: 'POST',
        headers: { apikey: key, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email || `${crypto.randomUUID()}@example.invalid`,
          password,
          // Passed on to Auth, which checks it when CAPTCHA protection is on.
          ...(captcha ? { gotrue_meta_security: { captcha_token: captcha } } : {}),
        }),
      })
      if (!auth.ok || !email) return denied()
      const { access_token, refresh_token } = await auth.json()
      return Response.json({ access_token, refresh_token }, { headers: cors })
    } catch {
      return denied()
    }
  }
}
