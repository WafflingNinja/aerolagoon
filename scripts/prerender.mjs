// Runs after `vite build`. GitHub Pages serves files only, and the app routes on the client, so
// without this step every address but the home page would answer 404 and search engines would
// skip it. This writes:
//   dist/404.html               the app, for addresses that have no page of their own yet
//   dist/<route>.html           the app with its own title, description and link preview, for
//                               each public page, board and discussion
//   dist/sitemap.xml            every public page, board and discussion
// Discussions started after a build open through 404.html until the next publish.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { loadEnv } from 'vite'
import { PAGES as LEGAL } from '../src/legal/pages.js'

const root = process.argv[2] || 'dist'
const { VITE_SUPABASE_URL: url, VITE_SUPABASE_ANON_KEY: key } = loadEnv('production', '.')
const template = readFileSync(join(root, 'index.html'), 'utf8')
const site = template.match(/<link rel="canonical" href="([^"]+)"/)[1]

const escape = (text) => String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
// A plain-text summary of a post's Markdown for search results and link previews.
const summary = (markdown = '', length = 155) => {
  const text = markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_~`#>|]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  return text.length > length ? text.slice(0, length - 1).replace(/\s+\S*$/, '') + '…' : text
}

function page(route, { title, description, type = 'website', body = '' }) {
  const address = site + route
  const fullTitle = escape(`${title} • AeroLagoon`)
  // Functions as replacements, so a $ in a title stays literal.
  const set = (html, pattern, value) => html.replace(pattern, (_, start) => start + value + '"')
  let html = template.replace(/<title>[^<]*<\/title>/, () => `<title>${fullTitle}</title>`)
  html = set(html, /(<meta\s+name="description"\s+content=")[^"]*"/, escape(description))
  html = set(html, /(<meta property="og:type" content=")[^"]*"/, type)
  html = set(html, /(<meta property="og:title" content=")[^"]*"/, fullTitle)
  html = set(html, /(<meta\s+property="og:description"\s+content=")[^"]*"/, escape(description))
  html = set(html, /(<meta property="og:url" content=")[^"]*"/, address)
  html = set(html, /(<link rel="canonical" href=")[^"]*"/, address)
  html = html.replace(
    '<div id="root"></div>',
    () => `<div id="root"></div>\n    <noscript><h1>${escape(title)}</h1>${body}</noscript>`,
  )
  // thread/12.html, not thread/12/index.html: Pages serves it at /thread/12 without a redirect.
  mkdirSync(join(root, route, '..'), { recursive: true })
  writeFileSync(join(root, route + '.html'), html)
}

// Reads every row of a public view, in pages, with the public key.
async function rows(view, query) {
  const all = []
  for (let from = 0; ; from += 1000) {
    const response = await fetch(`${url}/rest/v1/${view}?${query}`, {
      headers: { apikey: key, Authorization: `Bearer ${key}`, Range: `${from}-${from + 999}` },
    })
    if (!response.ok) throw Error(`${view}: HTTP ${response.status} ${await response.text()}`)
    const batch = await response.json()
    all.push(...batch)
    if (batch.length < 1000) return all
  }
}

writeFileSync(join(root, '404.html'), template)

const fixed = {
  forums: ['Forums', 'Every board on AeroLagoon, the Frutiger Aero and retro tech forum.'],
  latest: ['Latest discussions', 'The newest conversations on AeroLagoon.'],
  members: ['Members', 'The people of AeroLagoon.'],
  games: ['Lagoon Arcade', 'Small original games with community leaderboards.'],
  search: ['Search', 'Search AeroLagoon discussions and members.'],
  login: ['Log in', 'Log in to AeroLagoon.'],
  register: ['Join', 'Join AeroLagoon for free to post, react and chat.'],
  forgot: ['Reset your password', 'Get a link to choose a new AeroLagoon password.'],
  rules: ['Community Rules', 'How we keep AeroLagoon friendly.'],
  privacy: ['Privacy Policy', 'What AeroLagoon stores and why.'],
  terms: ['Terms of Service', 'The terms for using AeroLagoon.'],
  cookies: ['Cookies and storage', 'What AeroLagoon keeps in your browser.'],
  copyright: ['Copyright notices', 'Credits and licences for AeroLagoon.'],
  about: [
    'About and security',
    'Why AeroLagoon is a custom build, how it is protected and what is not done yet.',
  ],
}
for (const name of LEGAL) if (!fixed[name]) throw Error(`Add a title for the ${name} page`)
for (const [route, [title, description]] of Object.entries(fixed))
  page(route, { title, description })

const today = new Date().toISOString().slice(0, 10)
const entries = [
  ['', today],
  ...['forums', 'latest', 'members', 'games', 'rules', 'privacy', 'terms', 'about'].map((r) => [
    r,
    today,
  ]),
]
let boards = [],
  threads = []
if (url && key) {
  try {
    const [boardRows, threadRows, openers] = await Promise.all([
      rows('board_stats', 'select=id,name,description&order=id'),
      rows('discussions', 'select=id,title,description,board,last_post_at&order=id'),
      rows('entries', 'select=thread_id,body&op=eq.true&order=id'),
    ])
    const opener = new Map(openers.map((p) => [p.thread_id, p.body]))
    boards = boardRows
    threads = threadRows.map((t) => ({ ...t, body: opener.get(t.id) || '' }))
  } catch (error) {
    // A release must list every discussion. A local build may run offline.
    if (process.env.CI) throw error
    console.warn(`Prerender skipped boards and discussions: ${error.message}`)
  }
} else console.warn('Prerender skipped boards and discussions: no Supabase settings')

for (const b of boards) {
  page(`board/${b.id}`, {
    title: b.name,
    description: b.description || `The ${b.name} board on AeroLagoon.`,
  })
  entries.push([`board/${b.id}`, today])
}
for (const t of threads) {
  const description =
    summary(t.body) || t.description || `A discussion in ${t.board} on AeroLagoon.`
  page(`thread/${t.id}`, {
    title: t.title,
    description,
    type: 'article',
    body: `<p>${escape(summary(t.body, 600))}</p><p>In ${escape(t.board)}.</p>`,
  })
  entries.push([`thread/${t.id}`, t.last_post_at.slice(0, 10)])
}

writeFileSync(
  join(root, 'sitemap.xml'),
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    entries
      .map(([route, day]) => `  <url><loc>${site}${route}</loc><lastmod>${day}</lastmod></url>`)
      .join('\n') +
    '\n</urlset>\n',
)
console.log(
  `Prerendered ${Object.keys(fixed).length} pages, ${boards.length} boards and ${threads.length} discussions`,
)
