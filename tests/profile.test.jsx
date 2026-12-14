// @vitest-environment jsdom
import { it, expect, vi } from 'vitest'
// The profile module's data calls are not used here; keep the Supabase client out of the test.
vi.mock('../src/api/games', () => ({}))
import { renderToStaticMarkup } from 'react-dom/server'
import { Banner, Scores, badgesFor, bannerUnlocked, DEFAULT_STYLE } from '../src/components/Profile'

it('shows the mood line as text, never as markup', () => {
  const html = renderToStaticMarkup(
    <Banner
      style={{
        ...DEFAULT_STYLE,
        mood: '<img src=x onerror=alert(1)>',
        accent: 'nope',
        banner: 'night',
      }}
      user={{ avatar: 'fish' }}
    >
      <h2>Alice</h2>
    </Banner>,
  )
  expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;')
  expect(html).not.toContain('<img')
  // An unknown accent falls back to aqua rather than reaching the style attribute.
  expect(html).toContain('--profile-accent:#19b5fe')
})
it('unlocks banners and badges from saved scores', () => {
  expect(bannerUnlocked('golden', { glide: 999 })).toBe(false)
  expect(bannerUnlocked('golden', { glide: 1000 })).toBe(true)
  expect(bannerUnlocked('lagoon', {})).toBe(true)
  expect(bannerUnlocked('made-up', {})).toBe(false)
  const user = { posts: 60, created_at: '2020-01-01T00:00:00Z' }
  expect(badgesFor(user, { pop: 700 }).map((b) => b.id)).toEqual([
    'first',
    'regular',
    'veteran',
    'quickfin',
  ])
  const html = renderToStaticMarkup(<Scores bests={{ glide: 1500, pop: 80 }} showcase="pop" />)
  expect(html.indexOf('Pop Rush')).toBeLessThan(html.indexOf('Lagoon Glide'))
})
