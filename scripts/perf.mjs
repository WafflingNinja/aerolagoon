// Measures the built site in headless Chromium against a mocked Supabase backend.
//
//   VITE_SUPABASE_URL=https://abcdefghijklmnopqrst.supabase.co \
//   VITE_SUPABASE_ANON_KEY=sb_publishable_dummy npm run build
//   npx vite preview --port 4173 --strictPort &
//   node scripts/perf.mjs [label] [--route=hash] [--effects=off|low|normal|high] [--width=1280]
//   node scripts/perf.mjs shot --route=games --shot=test-results/games.png [--look=JSON]
//
// It records load timings, long tasks, main-thread work, frame timing while scrolling and
// idle, and the CPU time the whole browser (all processes) uses while the page sits idle.
// Headless Chromium renders in software, so the numbers resemble a low-end machine without
// GPU acceleration. Compare runs on the same machine only.
import { readFileSync, readdirSync } from 'node:fs'
import { existsSync } from 'node:fs'
import { mockSupabase } from './mock-supabase.mjs'

const label = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'run'
const arg = (name, fallback) =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=')[1] ?? fallback
const route = arg('route', 'home')
const effects = arg('effects', '')
// Optional CSS injected after load, to attribute cost to one effect (for example --css=nofx).
const inject = arg('css', '')
const PROBES = {
  noblur: '*{backdrop-filter:none!important}',
  noanim: '*,*::before,*::after{animation:none!important}',
  nosky: '.sky,.bubbles{display:none!important}',
  nobubbles: '.bubbles{display:none!important}',
  noclouds: '.clouds{animation:none!important}',
  noticker: '.ticker-belt{animation:none!important}',
  noshoal: '.shoal{animation:none!important}',
  onebubble: '.soap:not(:first-child){display:none!important}',
  nosvg: '.sky svg{display:none!important}',
}
const base = arg('base', 'http://127.0.0.1:4173/aerolagoon/')
const marker = '--lagoon-perf-' + process.pid

const candidates = [
  process.env.CHROMIUM_PATH,
  '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',
].filter(Boolean)
const executablePath = candidates.find((p) => existsSync(p))
const { chromium } = await import('playwright')
const browser = await chromium.launch({ executablePath, args: [marker] })

const width = Number(arg('width', 1280))
// --shot=file.png saves a screenshot after loading and skips the measurements.
const shot = arg('shot', '')
const look = arg('look', '')

const page = await browser.newPage({ viewport: { width, height: 900 } })
const errors = []
page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 140)))
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message.slice(0, 140)))
await mockSupabase(page)
await page.addInitScript(
  ({ fx, look }) => {
    sessionStorage.setItem('lagoon-splash', 'seen')
    if (fx) localStorage.setItem('lagoon-look', JSON.stringify({ effects: fx, chosen: true }))
    if (look) localStorage.setItem('lagoon-look', look)
    // Never let the automatic effects check change a measured run.
    sessionStorage.setItem('lagoon-probe', 'done')
    window.__long = []
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) window.__long.push(e.duration)
    }).observe({ type: 'longtask', buffered: true })
    window.__lcp = 0
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) window.__lcp = e.startTime
    }).observe({ type: 'largest-contentful-paint', buffered: true })
  },
  { fx: effects, look },
)

const client = await page.context().newCDPSession(page)
await client.send('Performance.enable')
const metrics = async () =>
  Object.fromEntries(
    (await client.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]),
  )

// CPU time of the browser and all its child processes, in seconds.
const ticks = Number(process.env.CLK_TCK || 100)
function cpuSeconds() {
  const procs = {}
  for (const pid of readdirSync('/proc').filter((p) => /^\d+$/.test(p))) {
    try {
      const stat = readFileSync(`/proc/${pid}/stat`, 'utf8')
      const fields = stat.slice(stat.lastIndexOf(')') + 2).split(' ')
      const cmd = readFileSync(`/proc/${pid}/cmdline`, 'utf8')
      procs[pid] = { ppid: fields[1], cpu: (+fields[11] + +fields[12]) / ticks, cmd }
    } catch {
      /* process ended */
    }
  }
  const roots = Object.keys(procs).filter((p) => procs[p].cmd.includes(marker))
  const tree = new Set(roots)
  let grew = true
  while (grew) {
    grew = false
    for (const [pid, p] of Object.entries(procs))
      if (!tree.has(pid) && tree.has(p.ppid)) (tree.add(pid), (grew = true))
  }
  return [...tree].reduce((s, p) => s + procs[p].cpu, 0)
}

// Frame intervals from requestAnimationFrame over a window, optionally while scrolling.
const frames = (ms, scroll) =>
  page.evaluate(
    ([ms, scroll]) =>
      new Promise((done) => {
        const times = []
        const start = performance.now()
        let dir = 1
        function tick(t) {
          times.push(t)
          if (scroll) {
            const max = document.documentElement.scrollHeight - innerHeight
            if (scrollY >= max - 5) dir = -1
            if (scrollY <= 0) dir = 1
            scrollBy(0, dir * 14)
          }
          if (t - start < ms) requestAnimationFrame(tick)
          else {
            const gaps = times
              .slice(1)
              .map((v, i) => v - times[i])
              .sort((a, b) => a - b)
            done({
              fps: +((gaps.length / (times.at(-1) - times[0])) * 1000).toFixed(1),
              p95: +gaps[Math.floor(gaps.length * 0.95)].toFixed(1),
              janky: gaps.filter((g) => g > 50).length,
            })
          }
        }
        requestAnimationFrame(tick)
      }),
    [ms, scroll],
  )

const t0 = Date.now()
await page.goto(base + '#' + route, { waitUntil: 'load' })
await page.waitForSelector(arg('wait', '.panel'), { timeout: 15000 })
if (shot) {
  await page.screenshot({ path: shot, fullPage: arg('full', '') === '1' })
  console.log('saved', shot, errors.length ? errors : 'no console errors')
  await browser.close()
  process.exit(0)
}
if (inject)
  await page.addStyleTag({
    content: inject
      .split(',')
      .map((k) => PROBES[k])
      .join(''),
  })
await page.waitForTimeout(1500)
const load = await page.evaluate(() => {
  const nav = performance.getEntriesByType('navigation')[0]
  const fcp = performance.getEntriesByName('first-contentful-paint')[0]
  const js = performance
    .getEntriesByType('resource')
    .filter((r) => r.name.endsWith('.js'))
    .reduce((s, r) => s + r.encodedBodySize, 0)
  return {
    domContentLoaded: Math.round(nav.domContentLoadedEventEnd),
    load: Math.round(nav.loadEventEnd),
    fcp: Math.round(fcp?.startTime || 0),
    lcp: Math.round(window.__lcp),
    jsBytesLoaded: js,
    longTasks: window.__long.length,
    longTaskMs: Math.round(window.__long.reduce((a, b) => a + b, 0)),
    domNodes: document.getElementsByTagName('*').length,
  }
})
const m0 = await metrics()
const c0 = cpuSeconds()
const idle = await frames(5000, false)
const c1 = cpuSeconds()
const m1 = await metrics()
await page.evaluate(() => (window.__long = []))
const scroll = await frames(5000, true)
const c2 = cpuSeconds()
const m2 = await metrics()
const scrollLong = await page.evaluate(() => window.__long.length)
// Someone reading without touching the page: ambient motion may pause after ten seconds.
await page.waitForTimeout(11000)
const c3 = cpuSeconds()
const reading = await frames(5000, false)
const c4 = cpuSeconds()
const ms = (a, b, key) => Math.round((b[key] - a[key]) * 1000)
const result = {
  label,
  route,
  effects: effects || 'default',
  width,
  load,
  idle5s: {
    ...idle,
    browserCpuMs: Math.round((c1 - c0) * 1000),
    mainThreadTaskMs: ms(m0, m1, 'TaskDuration'),
    styleRecalcMs: ms(m0, m1, 'RecalcStyleDuration'),
    layoutMs: ms(m0, m1, 'LayoutDuration'),
  },
  scroll5s: {
    ...scroll,
    longTasks: scrollLong,
    browserCpuMs: Math.round((c2 - c1) * 1000),
    mainThreadTaskMs: ms(m1, m2, 'TaskDuration'),
  },
  reading5s: { ...reading, browserCpuMs: Math.round((c4 - c3) * 1000) },
  consoleErrors: errors,
  wallMs: Date.now() - t0,
}
console.log(JSON.stringify(result, null, 1))
await browser.close()
