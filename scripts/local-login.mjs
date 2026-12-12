import { url, key } from './test-project.mjs'
import { readFileSync } from 'node:fs'
import { parseEnv } from 'node:util'
import { handler } from '../supabase/functions/username-login/handler.js'
const invoke = handler(
  url,
  parseEnv(readFileSync('.env.test.local', 'utf8')).SUPABASE_SERVICE_ROLE_KEY,
  key,
)
export async function localLogin(req, res) {
  if (
    req.method !== 'POST' ||
    !['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress) ||
    req.headers.origin !== 'http://' + req.headers.host ||
    !/^localhost:\d+$|^127\.0\.0\.1:\d+$/.test(req.headers.host)
  ) {
    res.writeHead(403).end()
    return
  }
  let body = ''
  for await (const chunk of req) {
    body += chunk
    if (body.length > 4096) {
      res.writeHead(413).end()
      return
    }
  }
  const response = await invoke(new Request('http://localhost', { method: 'POST', body }))
  res
    .writeHead(response.status, { 'Cache-Control': 'no-store', 'Content-Type': 'application/json' })
    .end(await response.text())
}
