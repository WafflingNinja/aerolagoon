import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const { VITE_SUPABASE_URL: url, VITE_SUPABASE_ANON_KEY: key } = process.env
const root = process.argv[2] || 'dist'
const files = readdirSync(root, { recursive: true, withFileTypes: true })
let hasUrl = false
let hasKey = false

function isAnon(value) {
  try {
    return JSON.parse(Buffer.from(value.split('.')[1], 'base64url')).role === 'anon'
  } catch {
    return false
  }
}

if (
  !/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url) ||
  !(key?.startsWith('sb_publishable_') || isAnon(key))
) {
  throw Error('Expected a project URL and public key for the release.')
}

for (const file of files.filter((item) => item.isFile())) {
  const source = readFileSync(join(file.parentPath, file.name), 'utf8')
  // The SDK compares both literal prefixes in its API key type guard. Match only
  // that paired comparison, never a prefix followed by any key material.
  const scanned = source.replace(
    /\b(\w+)\.startsWith\(`sb_publishable_`\)\|\|\1\.startsWith\(`sb_secret_`\)/g,
    '',
  )
  const forbidden =
    /service_role|sb_secret_|SUPABASE_(?:DB_PASSWORD|SERVICE_ROLE_KEY|ACCESS_TOKEN)|DEMO_PASSWORD|sbp_[\w-]{20,}|-----BEGIN [^\n]*PRIVATE KEY-----/i
  const tokens = scanned.match(/eyJ[\w-]+\.[\w-]+\.[\w-]+/g) || []
  const targets = scanned.match(/https:\/\/[a-z0-9]+\.supabase\.co\b/g) || []
  if (
    forbidden.test(scanned) ||
    tokens.some((token) => token !== key || !isAnon(token)) ||
    targets.some((target) => target !== url)
  ) {
    throw Error('Unexpected credentials or project in release build. Upload refused.')
  }
  hasUrl ||= source.includes(url)
  hasKey ||= source.includes(key)
}
if (!hasUrl || !hasKey) throw Error('Release does not contain the expected public configuration.')
console.log('Verified public project configuration and credential markers.')
