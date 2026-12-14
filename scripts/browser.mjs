import { readFileSync, mkdirSync, existsSync } from 'node:fs'
import { parseEnv } from 'node:util'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
import { url } from './test-project.mjs'
const engine = process.argv.includes('--firefox') ? 'firefox' : 'chromium'
if (engine === 'chromium' && existsSync('node_modules/.browsers'))
  process.env.PLAYWRIGHT_BROWSERS_PATH = resolve('node_modules/.browsers')
const browser = await (await import('playwright'))[engine].launch()
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
const errors = [],
  issues = []
page.on('console', (msg) => {
  if (['error', 'warning'].includes(msg.type()))
    errors.push(
      msg.text().includes('__cf_bm')
        ? 'Cloudflare cookie rejected'
        : msg
            .text()
            .replace(/\S+:\/\/\S+|[a-zA-Z0-9_-]{20,}/g, '[redacted]')
            .slice(0, 110),
    )
})
page.on('pageerror', (e) => errors.push(e.name))
page.setDefaultTimeout(9000)
mkdirSync('test-results', { recursive: true })
const shot = async (file) => page.screenshot({ path: file, animations: 'disabled' })
const hash = (route) => page.evaluate((value) => (location.hash = value), route)
async function navigate(route, selector) {
  await hash(route)
  await page.waitForSelector(selector)
}
async function check(label) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)
  if (overflow) issues.push(label + ' overflow')
  if (await page.locator('main [role=alert]').count()) issues.push(label + ' alert')
}
async function matrix(label, { capture = false } = {}) {
  for (const theme of ['Day', 'Sunset']) {
    if ((await page.locator('html').getAttribute('data-theme')) !== theme)
      await page.getByLabel('Switch theme').click()
    await page.waitForSelector(`html[data-theme=${theme}]`)
    if (label === 'modal') {
      await page.getByRole('button', { name: 'Report thread', exact: true }).click()
      await page.waitForSelector('dialog[open]')
    }
    for (const width of [1280, 768, 375]) {
      await page.setViewportSize({ width, height: width === 375 ? 812 : 900 })
      await check(`${label} ${theme} ${width}`)
      if (width === 1280)
        assert.ok(
          await page
            .locator('nav')
            .evaluate(
              (n) =>
                n.offsetHeight < 85 &&
                [...n.querySelectorAll('.navlinks>a')].every(
                  (a) => a.scrollWidth <= a.clientWidth + 1 && a.offsetHeight < 43,
                ),
            ),
        )
      const save = capture && process.argv.includes('--capture') && engine === 'chromium'
      await shot(`${save ? 'assets' : 'test-results'}/${label}-${theme}-${width}.png`)
    }
    if (label === 'modal') {
      await page.keyboard.press('Escape')
      await page.waitForSelector('dialog[open]', { state: 'detached' })
      assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Report thread')
    }
  }
  await page.setViewportSize({ width: 1280, height: 900 })
  if ((await page.locator('html').getAttribute('data-theme')) === 'Sunset')
    await page.getByLabel('Switch theme').click()
  await page.waitForSelector('html[data-theme=Day]')
  console.log(label, 'checked at 3 widths in both themes')
}
try {
  const base = 'http://127.0.0.1:5174/aerolagoon/'
  assert.ok(
    (await (await fetch(base)).text()).includes(url),
    'The browser must be pointed at the test project',
  )
  await page.goto(base)
  assert.ok(
    (
      await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content')
    ).includes(url),
  )
  await page.waitForSelector('.shout')
  await page.waitForSelector('.intro .stats')
  await page.waitForSelector('.board')
  assert.equal(await page.locator('.directory .board').count(), 10)
  await matrix('lagoon', { capture: true })
  const button = (name) => page.getByRole('button', { name, exact: true })
  await button('Minimize Welcome Lagoon').click()
  await button('Expand Welcome Lagoon').click()
  await button('Maximize Welcome Lagoon').click()
  await button('Restore Welcome Lagoon').click()
  await button('Close Live shoutbox').click()
  await button('Show Live shoutbox').click()
  await page.setViewportSize({ width: 375, height: 812 })
  await button('Menu').click()
  await page.locator('nav a[href="/aerolagoon/register"]').click()
  await page.waitForSelector('[name=confirm]')
  await matrix('register')
  await navigate('login', '.center form button')
  await button('Log in').waitFor()
  await matrix('login')
  await page.fill('[name=username]', 'LagoonHost')
  await page.fill(
    '[name=password]',
    parseEnv(readFileSync('.env.demo.local', 'utf8')).DEMO_PASSWORD,
  )
  await button('Log in').click()
  await page.waitForSelector('nav a[href="/aerolagoon/admin"]')
  await navigate('forums', '.directory .board')
  await page.locator('.board a[href="/aerolagoon/board/1"]').click()
  await page.waitForSelector('.subject a[href^="/aerolagoon/thread/"]')
  await matrix('board')
  await page.locator('.subject a[href^="/aerolagoon/thread/"]').first().click()
  await page.waitForSelector('#reply textarea')
  await matrix('thread')
  await matrix('modal')
  await page.fill('#reply textarea', '<script>alert(1)</script> **test**')
  await button('Preview').click()
  assert.equal(await page.locator('#reply .prose strong').textContent(), 'test')
  assert.equal(await page.locator('#reply script').count(), 0)
  await navigate('search', '[name=q]')
  await page.fill('[name=q]', 'desktop')
  await page.locator('.center form button').click()
  await page.waitForSelector('mark')
  await check('search')
  await navigate('members', '.center .person')
  await page.locator('.center .person').first().click()
  await page.waitForSelector('.center .badge')
  await matrix('profile')
  await navigate('admin', '.center article')
  await matrix('admin')
  await navigate('admin/settings', '[name=tagline]')
  await check('settings')
  await navigate('messages', '.center .notice')
  await page.locator('.center .notice a[href^="/aerolagoon/messages/"]').first().click()
  await page.waitForSelector('.message')
  await matrix('conversation')
  await navigate('notifications', '.center .notice')
  await check('notifications')
  await navigate('saved', '.center .empty')
  await matrix('empty')
  await navigate('missing', '.center .empty')
  await page.getByText('Error 404').waitFor()
  await button('Log out').click()
  await page.waitForSelector('nav a[href="/aerolagoon/login"]')
  await check('signed out')
  console.log(
    engine,
    'layout issues:',
    issues,
    'console:',
    errors.length,
    [...new Set(errors)].slice(0, 4),
  )
  assert.equal(issues.length + errors.length, 0)
} catch (err) {
  console.error(
    'Browser failure',
    err.name,
    err.stack
      ?.split('\n')
      .find((l) => l.includes('browser.mjs'))
      ?.trim(),
    issues,
    errors.slice(0, 4),
    await page.locator('.center h2').count(),
    await page.locator('[role=alert]').count(),
    await page.evaluate(() => [
      location.pathname.split('/')[2],
      document.activeElement.tagName,
      innerWidth,
    ]),
  )
  process.exitCode = 1
} finally {
  await browser.close()
}
