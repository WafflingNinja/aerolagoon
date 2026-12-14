// A fake Supabase backend for browser checks of the built site: plausible forum content, an
// empty RPC answer and a realtime socket that accepts every join. Used by scripts/perf.mjs and
// scripts/play.mjs. Nothing here talks to a real project.
// Fake but plausible forum content, so the page renders full panels and lists.
const now = Date.now()
const ago = (min) => new Date(now - min * 60000).toISOString()
const icons = ['globe', 'dolphin', 'fish', 'clover', 'star', 'chat', 'drop', 'cd']
const member = (i) => ({
  id: `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`,
  username: 'member' + i,
  avatar: icons[i % icons.length],
  status: i % 3 ? 'Online' : 'Away',
  role: i === 1 ? 'admin' : 'member',
  posts: 200 - i * 7,
  threads: 10,
  rank: 'Dolphin',
  reputation: 4,
  created_at: ago(i * 900),
  bio: 'Hello from the lagoon.',
  signature: '',
})
const discussion = (i) => ({
  id: i,
  title: `Discussion number ${i} about glossy interfaces and aqua buttons`,
  description: 'A sample thread used for performance measurement.',
  username: 'member' + ((i % 9) + 1),
  author_role: 'member',
  board: 'General chat',
  board_id: 1 + (i % 6),
  replies: i * 3,
  views: i * 11,
  pinned: i === 1,
  locked: false,
  created_at: ago(i * 50),
  last_post_at: ago(i * 7),
  posts: 3 + (i % 5),
  people: 2 + (i % 3),
  member: member((i % 9) + 1),
})
const boards = Array.from({ length: 8 }, (_, i) => ({
  id: i + 1,
  category_id: (i % 4) + 1,
  name: 'Board ' + (i + 1),
  description: 'Talk about skeuomorphic gloss, wallpapers and retro hardware.',
  icon: icons[i % icons.length],
  threads: 20 + i,
  posts: 140 + i * 9,
  staff_only: false,
  latest: {
    post: i + 1,
    title: 'Latest post title ' + i,
    username: 'member2',
    role: 'member',
    at: ago(i * 30),
  },
}))
export const tables = {
  categories: Array.from({ length: 4 }, (_, i) => ({
    id: i + 1,
    name: ['The lagoon', 'Retro tech', 'Creative corner', 'Off topic'][i],
    description: 'Category description.',
    icon: icons[i],
  })),
  board_stats: boards,
  site_settings: [{ id: 1, tagline: 'Glossy forums for glossy people.' }],
  community: [{ members: 120, threads: 64, posts: 900, online: 9 }],
  members: Array.from({ length: 12 }, (_, i) => member(i + 1)),
  discussions: Array.from({ length: 15 }, (_, i) => discussion(i + 1)),
  entries: Array.from({ length: 10 }, (_, i) => ({
    ...discussion(i + 1),
    thread_id: 1,
    author: member(2).id,
    body: `Post body ${i}\n\nSome **bold** text, a [link](https://example.com) and a list:\n\n- one\n- two`,
    op: i === 0,
    edited_at: null,
    reactions: {},
  })),
  active_threads: Array.from({ length: 5 }, (_, i) => discussion(i + 1)),
  shout_history: Array.from({ length: 6 }, (_, i) => ({
    id: i + 1,
    body: 'Hello lagoon :) shout number ' + i,
    created_at: ago(i * 3),
    author: member(i + 1).id,
    member: member(i + 1),
  })),
  game_leaderboard: Array.from({ length: 10 }, (_, i) => ({
    game: 'glide',
    user_id: member(i + 1).id,
    username: 'member' + (i + 1),
    avatar: icons[i % icons.length],
    score: 5000 - i * 321,
    created_at: ago(i * 60),
  })),
}

export async function mockSupabase(page) {
  await page.route(/supabase\.co\/(rest|auth|functions)\//, (r) => {
    const url = new URL(r.request().url())
    const name = url.pathname.split('/').pop()
    if (url.pathname.includes('/rpc/')) return r.fulfill({ json: null })
    // Simple "column=eq.value" filters, so single-row lookups find their row.
    let rows = tables[name] || []
    for (const [key, value] of url.searchParams)
      if (value.startsWith('eq.') && rows.some((row) => key in row))
        rows = rows.filter((row) => String(row[key]) === value.slice(3))
    const single = (r.request().headers().accept || '').includes('vnd.pgrst.object')
    return r.fulfill({
      json: single ? rows[0] || null : rows,
      headers: { 'content-range': `0-${rows.length}/${rows.length}` },
    })
  })
  await page.routeWebSocket(/realtime/, (ws) =>
    ws.onMessage((msg) => {
      try {
        const [join, ref, topic, event] = JSON.parse(msg)
        ws.send(JSON.stringify([join, ref, topic, 'phx_reply', { status: 'ok', response: {} }]))
        void event
      } catch {
        /* ignore */
      }
    }),
  )
}
