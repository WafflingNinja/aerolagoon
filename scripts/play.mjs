// Plays each minigame for a short while in headless Chromium against the fake backend, to check
// that the games start, run, end and record achievements without console errors.
//   node scripts/play.mjs   (with "npx vite preview --port 4173" serving a build)
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
import { mockSupabase } from './mock-supabase.mjs'
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',
})
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
const errors = []
page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 200)))
page.on('pageerror', (e) => errors.push('pageerror ' + e.message))
await mockSupabase(page)
await page.addInitScript(() => sessionStorage.setItem('lagoon-splash', 'seen'))
const base = 'http://127.0.0.1:4173/aerolagoon/'
const out = 'test-results/'
mkdirSync(out, { recursive: true })
// Glide
await page.goto(base + '#game/glide')
await page.getByRole('button', { name: 'Start swimming' }).click()
await page.keyboard.down('ArrowUp')
await page.waitForTimeout(1200)
await page.keyboard.up('ArrowUp')
await page.keyboard.down('ArrowDown')
await page.waitForTimeout(1500)
await page.keyboard.up('ArrowDown')
await page.waitForTimeout(1500)
console.log('glide hud', await page.locator('.hud').innerText())
await page.locator('.arena').screenshot({ path: out + 'glide-play.png' })
// let it end (jellies) up to 40s
await page
  .waitForSelector('text=Splash!', { timeout: 60000 })
  .catch(() => console.log('glide did not end in time'))
console.log(
  'glide end',
  await page
    .locator('.overlay')
    .innerText()
    .catch(() => '?'),
  await page.locator('.saved').innerText(),
)
// Pop
await page.evaluate(() => (location.hash = 'game/pop'))
await page.getByRole('button', { name: 'Start popping' }).click()
const canvas = page.locator('.arena canvas')
for (let i = 0; i < 60; i++) {
  const box = await canvas.boundingBox()
  await page.mouse.click(
    box.x + Math.random() * box.width,
    box.y + box.height * (0.3 + Math.random() * 0.6),
  )
  await page.waitForTimeout(50)
}
console.log('pop hud', await page.locator('.hud').innerText())
await page.locator('.arena').screenshot({ path: out + 'pop-play.png' })
await page.waitForSelector('text=Time!', { timeout: 40000 })
console.log('pop end', await page.locator('.overlay b').innerText())
// Shells: cheat by reading aria labels after flipping
await page.evaluate(() => (location.hash = 'game/shells'))
await page.getByRole('button', { name: 'Start matching' }).click()
for (let i = 0; i < 16; i++) {
  const b = page.locator('.shell').nth(i)
  if (await b.isDisabled()) continue
  await b.click()
  await page.waitForTimeout(20)
  const icon = await b.getAttribute('aria-label')
  // find partner by brute force
  for (let j = i + 1; j < 16; j++) {
    const c = page.locator('.shell').nth(j)
    if (await c.isDisabled()) continue
    await c.click()
    await page.waitForTimeout(20)
    const other = await c.getAttribute('aria-label')
    if (other === icon) break
    await page.waitForTimeout(800)
    await b.click()
    await page.waitForTimeout(20)
  }
}
await page.waitForTimeout(300)
console.log(
  'shells',
  await page
    .locator('.overlay')
    .innerText()
    .catch(() => 'no overlay'),
)
await page.locator('.arena').screenshot({ path: out + 'shells.png' })
// Bloom
await page.evaluate(() => (location.hash = 'game/bloom'))
await page.waitForSelector('.lily')
await page.locator('.arena').screenshot({ path: out + 'bloom.png' })
await page.locator('.lily').nth(12).click()
console.log('bloom hud', await page.locator('.hud').innerText())
await page.evaluate(() => (location.hash = 'games'))
await page.waitForSelector('.trophies')
console.log('trophies got', await page.locator('.trophies li.got').count())
// Customize dialog and a member profile
await page.getByRole('button', { name: 'Customize the site' }).click()
await page.waitForSelector('dialog.customize[open]')
await page.getByText('Night swim').click()
await page.locator('dialog.customize').screenshot({ path: out + 'customize.png' })
console.log(
  'theme after choosing Night swim:',
  await page.locator('html').getAttribute('data-theme'),
)
await page.keyboard.press('Escape')
await page.evaluate(() => (location.hash = 'member/00000000-0000-4000-8000-000000000001'))
await page.waitForSelector('.profile-banner', { timeout: 8000 }).catch(async () => {
  console.log('profile failed', errors, await page.locator('.center').innerText())
})
await page.screenshot({ path: out + 'profile.png' })
console.log('saved look', await page.evaluate(() => localStorage.getItem('lagoon-look')))
console.log('errors', errors)
await browser.close()
