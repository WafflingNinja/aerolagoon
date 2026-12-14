import { handler } from './handler.js'
// ALLOWED_ORIGINS: comma-separated list of site origins (scheme and host, no path) that may call
// this function from a browser. Without it, only the live site and the local dev servers may.
const origins = (
  Deno.env.get('ALLOWED_ORIGINS') ??
  'https://wafflingninja.github.io,http://localhost:5173,http://127.0.0.1:5173,http://127.0.0.1:5174'
)
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean)
Deno.serve(
  handler(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    Deno.env.get('SUPABASE_ANON_KEY')!,
    origins,
  ),
)
