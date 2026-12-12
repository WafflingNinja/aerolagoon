import { defineConfig, loadEnv } from 'vite'
export default defineConfig(({ mode, command }) => {
  const { VITE_SUPABASE_URL: url, VITE_SUPABASE_ANON_KEY: key } = loadEnv(mode, process.cwd())
  if (
    !/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url) ||
    !(
      key?.startsWith('sb_publishable_') ||
      (key?.startsWith('ey') &&
        JSON.parse(Buffer.from(key.split('.')[1], 'base64url')).role === 'anon')
    )
  )
    throw Error('Set a Supabase URL and public client key')
  return {
    base: '/aerolagoon/',
    define: {
      __LOCAL_AUTH__: JSON.stringify(command === 'serve' && process.env.LAGOON_LOCAL_AUTH === '1'),
    },
    plugins: [
      {
        name: 'lagoon-csp',
        transformIndexHtml: (html) =>
          html.replace('PROJECT_ORIGINS', `${url} ${url.replace('https:', 'wss:')}`),
      },
      {
        name: 'test-only-login',
        async configureServer(server) {
          if (process.env.LAGOON_LOCAL_AUTH !== '1') return
          const { localLogin } = await import('./scripts/local-login.mjs')
          server.middlewares.use('/aerolagoon/api/username-login', localLogin)
        },
      },
    ],
  }
})
