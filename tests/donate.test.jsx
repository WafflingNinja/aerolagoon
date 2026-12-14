// @vitest-environment jsdom
import { it, expect, vi, afterEach } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { donateLink } from '../src/lib/donate'
afterEach(() => {
  vi.unstubAllEnvs()
  vi.resetModules()
})
it('accepts only plain https donation addresses', () => {
  expect(donateLink('https://ko-fi.com/someone')).toEqual({
    url: 'https://ko-fi.com/someone',
    host: 'ko-fi.com',
  })
  expect(donateLink('  https://www.buymeacoffee.com/someone ').host).toBe('buymeacoffee.com')
  for (const bad of [
    undefined,
    '',
    'ko-fi.com/someone',
    'http://ko-fi.com/someone',
    'javascript:alert(1)',
    'https://user:pass@ko-fi.com/',
  ])
    expect(donateLink(bad)).toBe(null)
})
async function legal(name, url) {
  vi.stubEnv('VITE_DONATE_URL', url)
  vi.resetModules()
  const { Legal } = await import('../src/pages/Legal')
  return renderToStaticMarkup(<Legal name={name} />)
}
it('names the donation platform in the legal pages only when one is set', async () => {
  expect(await legal('privacy', 'https://ko-fi.com/someone')).toContain('ko-fi.com</b> handles')
  expect(await legal('terms', 'https://ko-fi.com/someone')).toContain('Donations are voluntary')
  expect(await legal('privacy', '')).not.toContain('donation')
  expect(await legal('terms', '')).not.toContain('Donations')
})
