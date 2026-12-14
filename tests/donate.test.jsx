// @vitest-environment jsdom
import { it, expect, vi, afterEach } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { donateLink, bitcoinAddress } from '../src/lib/donate'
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
it('accepts only mainnet Bitcoin address formats', () => {
  for (const good of [
    'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq',
    'bc1p5d7rjq7g6rdk2yhzks9smlaqtedr4dekq08ge8ztwac72sfr9rusxg3297',
    '1BvBMSEYstWetqTFn5Au4m4GFg7xJaNVN2',
    '3J98t1WpEZ73CNmQviecrnyiWrnqRhWNLy',
  ])
    expect(bitcoinAddress(' ' + good + ' ')).toBe(good)
  for (const bad of [
    undefined,
    '',
    'tb1qw508d6qejxtdg4y5r3zarvary0c5xw7kxpjzsx',
    'bc1qO0000000000000000000',
    '0x52908400098527886E0F7030069857D2E4169EE7',
    'bitcoin:1BvBMSEYstWetqTFn5Au4m4GFg7xJaNVN2',
    '<script>',
  ])
    expect(bitcoinAddress(bad)).toBe('')
})
async function legal(name, url, bitcoin = '') {
  vi.stubEnv('VITE_DONATE_URL', url)
  vi.stubEnv('VITE_BITCOIN_ADDRESS', bitcoin)
  vi.resetModules()
  const { Legal } = await import('../src/pages/Legal')
  return renderToStaticMarkup(<Legal name={name} />)
}
it('names the donation platform in the legal pages only when one is set', async () => {
  expect(await legal('privacy', 'https://ko-fi.com/someone')).toContain('ko-fi.com</b> handles')
  expect(await legal('terms', 'https://ko-fi.com/someone')).toContain('Donations are voluntary')
  expect(await legal('privacy', '')).not.toContain('donation')
  expect(await legal('terms', '')).not.toContain('Donations')
  const btc = '1BvBMSEYstWetqTFn5Au4m4GFg7xJaNVN2'
  expect(await legal('privacy', '', btc)).toContain('Every Bitcoin payment is public')
  const terms = await legal('terms', '', btc)
  expect(terms).toContain('cannot be reversed')
  expect(terms).not.toContain('refunds, if any')
})
