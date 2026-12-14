import { randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
import { admin, url } from './test-project.mjs'

if (existsSync('node_modules/.browsers')) {
  process.env.PLAYWRIGHT_BROWSERS_PATH = resolve('node_modules/.browsers')
}
const { chromium } = await import('playwright')
const browser = await chromium.launch()
const base = 'http://127.0.0.1:5174/aerolagoon/'
const ids = []
const errors = []
const run = randomUUID().slice(0, 8)
const button = (page, name) => page.getByRole('button', { name, exact: true })
// Writing a route into the hash makes the app move to its address, such as /aerolagoon/thread/3.
const go = (page, route) => page.evaluate((hash) => (location.hash = hash), route)
async function checked(req) {
  const { data, error } = await req
  if (error) throw Error(error.code || 'API failure')
  return data
}
async function login(label) {
  const username = label + run
  const email = `${username}@example.com`
  const password = 'Az8!' + randomUUID()
  const { user } = await checked(
    admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { username },
    }),
  )
  ids.push(user.id)
  const page = await browser.newPage()
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.type())
  })
  page.on('pageerror', (e) => errors.push(e.name))
  page.setDefaultTimeout(12000)
  await page.goto(base + 'login')
  assert.ok(
    (
      await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content')
    ).includes(url),
  )
  await page.fill('[name=username]', email)
  await page.fill('[name=password]', password)
  await button(page, 'Log in').click()
  await page.waitForSelector('a[href="/aerolagoon/messages"]')
  return { page, username, id: user.id }
}
let step = 'login'
try {
  const a = await login('Alpha'),
    b = await login('Beta')
  step = 'profile'
  await go(a.page, 'member/' + a.id)
  await button(a.page, 'Edit profile').click()
  await a.page.check('[value=clover]')
  await a.page.fill('[name=bio]', 'Testing the waters')
  await a.page.selectOption('[name=status]', 'Away')
  await button(a.page, 'Save').click()
  await a.page.getByText('Testing the waters', { exact: true }).waitFor()
  step = 'create a thread'
  await go(a.page, 'board/1')
  await button(a.page, '+ New thread').click()
  await a.page.fill('[name=subject]', `Journey ${run}`)
  await a.page.fill('.center textarea', 'An **original** post')
  await button(a.page, 'Create thread').click()
  await a.page.locator('article .prose strong').waitFor()
  const route = await a.page.evaluate(() => location.pathname.replace(/^\/aerolagoon\//, ''))
  await button(a.page, 'Bookmark').click()
  await button(a.page, 'Remove bookmark').waitFor()
  await button(a.page, 'Follow').click()
  await button(a.page, 'Unfollow').waitFor()
  step = 'reaction and quoted reply'
  await go(b.page, route)
  await button(b.page, 'heart').click()
  for (const p of [a.page, b.page])
    await p.locator('article button[aria-label=heart]').filter({ hasText: '1' }).waitFor()
  await b.page.locator('article').getByRole('button', { name: 'Quote', exact: true }).click()
  await b.page.fill('#reply textarea', 'Quoted response')
  await button(b.page, 'Post reply').click()
  await b.page.getByText('Quoted response', { exact: true }).waitFor()
  await a.page.locator('summary[aria-label="Notifications: 2 unread"]').click()
  await a.page
    .locator('nav .dropdown')
    .getByText(/quoted your post/)
    .click()
  await a.page.getByText('Quoted response', { exact: true }).waitFor()
  step = 'edit and remove reply'
  await button(b.page, 'Edit').click()
  await b.page.fill('article textarea[name=content]', 'Revised response')
  await button(b.page, 'Save changes').click()
  await b.page.getByText('Revised response', { exact: true }).waitFor()
  b.page.once('dialog', (dialog) => dialog.accept())
  await button(b.page, 'Delete').click()
  await b.page.getByText('Revised response', { exact: true }).waitFor({ state: 'detached' })
  step = 'private messages'
  await go(a.page, 'compose/' + b.username)
  await button(a.page, 'Send message').waitFor()
  await a.page.fill('.center textarea', 'Message ' + run)
  await button(a.page, 'Send message').click()
  await a.page.locator('.outgoing').waitFor()
  await go(b.page, 'messages')
  await b.page.locator('.center .notice a[href^="/aerolagoon/messages/"]').first().click()
  await b.page.fill('.center textarea', 'Reply ' + run)
  await button(b.page, 'Send message').click()
  await a.page
    .locator('.message')
    .filter({ hasText: 'Reply ' + run })
    .waitFor()
  step = 'shoutbox'
  await a.page.fill('.shout-form input', 'Wave ' + run)
  await button(a.page, 'Send').click()
  await b.page
    .locator('.shout')
    .filter({ hasText: 'Wave ' + run })
    .waitFor()
  assert.equal(errors.length, 0)
  console.log('Two independent Chromium sessions passed the end-to-end journey.')
} catch (e) {
  console.error(
    'Journey failed:',
    step,
    e.name,
    e.stack
      ?.split('\n')
      .find((l) => l.includes('journey.mjs'))
      ?.trim(),
    errors,
  )
  process.exitCode = 1
} finally {
  await browser.close()
  if (ids.length) {
    await checked(admin.from('threads').delete().in('author', ids))
    await checked(admin.from('shouts').delete().in('author', ids))
    const rooms = await checked(
      admin.from('conversation_members').select('conversation_id').in('user_id', ids),
    )
    if (rooms.length)
      await checked(
        admin
          .from('conversations')
          .delete()
          .in(
            'id',
            rooms.map((r) => r.conversation_id),
          ),
      )
    for (const id of ids) await checked(admin.auth.admin.deleteUser(id))
  }
}
