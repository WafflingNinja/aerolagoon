import { spawnSync } from 'node:child_process'
import { parseEnv } from 'node:util'
import { readFileSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'

const read = (path) => parseEnv(readFileSync(path, 'utf8'))
export const { VITE_SUPABASE_URL: url, VITE_SUPABASE_ANON_KEY: key } = read('.env.local')
const { SUPABASE_SERVICE_ROLE_KEY: secret, SUPABASE_DB_PASSWORD: password } =
  read('.env.test.local')
function cli(...args) {
  const proc = spawnSync('node_modules/.bin/supabase', args, {
    encoding: 'utf8',
    env: { ...process.env, SUPABASE_DB_PASSWORD: password },
    timeout: 90000,
  })
  if (proc.status !== 0) {
    const error = proc.stderr
      .replaceAll(password, '[hidden]')
      .replaceAll(secret, '[hidden]')
      .replaceAll(key, '[hidden]')
      .replace(/postgres(?:ql)?:\/\/\S+/g, '[connection]')
      .replace(/[a-z0-9]{20}\.supabase\.(com|co)|[a-z0-9]{20,}/gi, '[hidden]')
    throw Error(error.slice(-1100) || 'Supabase CLI failed')
  }
  return proc.stdout
}
const match = JSON.parse(cli('projects', 'list', '-o', 'json')).find(
  (p) => p.name === 'aerolagoon-test' && url === `https://${p.id}.supabase.co`,
)
if (!match || !secret || !key || !password)
  throw Error('Test project identity or credentials missing')
export const ref = match.id
export const client = (token = key) =>
  createClient(url, token, { auth: { persistSession: false, autoRefreshToken: false } })
export const admin = client(secret)
export const query = (sql) =>
  cli('db', 'query', `--remote=${ref}`, '--read-only', sql, '-o', 'json')
if (process.argv[2] === 'migrate') {
  cli('db', 'push', `--remote=${ref}`, '--skip-vault', '--yes')
  console.log('Test migrations applied.')
}
