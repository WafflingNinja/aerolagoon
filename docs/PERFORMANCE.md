# Performance

Members reported that the site felt slow and laggy. This page records what was measured, what
caused it, and what changed (December 2026).

## How it was measured

`scripts/perf.mjs` loads the production build in headless Chromium against a fake Supabase
backend (`scripts/mock-supabase.mjs`, 12 members, 15 threads, 8 boards). It records load
timings, long tasks, frame timing from `requestAnimationFrame` while idle and while scrolling,
and the CPU time used by every browser process.

    VITE_SUPABASE_URL=https://abcdefghijklmnopqrst.supabase.co \
    VITE_SUPABASE_ANON_KEY=sb_publishable_dummy npm run build
    npx vite preview --port 4173 --strictPort &
    npm run perf -- after-home                 # home page, 1280 × 900
    npm run perf -- thread --route=thread/1    # any hash route
    npm run perf -- wide --width=1600 --effects=low
    npm run perf -- probe --css=noblur,noanim  # switch one effect off to find its cost

Headless Chromium draws without a GPU, so the numbers resemble a low-end machine. They are
single runs on one 4-core container and vary by a few frames per second between runs. Compare
runs on the same machine only.

## What caused the lag

Switching single effects off (`--css=` probes) on the original build, home page at 1280 px:

| Probe | Idle fps | Idle CPU (ms per 5 s) | Scroll fps |
|---|---|---|---|
| Original | 17.1 | 5120 | 21.6 |
| No backdrop blur | 45.4 | 6290 | 59.4 |
| No CSS animations | 59.6 | 270 | 27.4 |
| Neither | 60.0 | 240 | 59.2 |

1. **Live backdrop blur on every panel.** `.panel`, `.welcome`, the footer, the ticker and the
   guest bar used `backdrop-filter: blur()`. Behind them sat a full-window sky that never stopped
   moving, so the browser re-blurred every panel on every frame and while scrolling.
2. **Ambient animation that never stopped.** Drifting clouds inside the full-window sky SVG (an
   SVG animation repaints the whole SVG each frame), twelve floating bubbles with inset
   shadows, the ticker and the footer fish all ran forever, even while someone was only reading.
   Together they kept the browser busy at about one full CPU core with nothing happening.
3. **Theme filters on the fixed sky.** Sunset (and the new dark themes) used a CSS `filter` on
   the full-window sky, which the parallax moved on every scroll frame. Night measured 28.6 fps
   while scrolling before this was replaced by a tint layer.
4. Smaller costs: the footer clock re-rendered the whole footer every second; the app context
   object was rebuilt on every render, so every widget re-rendered on any state change; the
   legal pages and account pages were in the first download.

## What changed

- No live blur anywhere. Glass is a denser tint over a still sky (`src/styles/effects.css`).
- Effects levels: Off, Low, Normal and High in Customize (`src/lib/look.js`). Reduced motion
  always means Off. Clouds drift only at High. Bubbles float only in the strips beside the page,
  never behind text, and only where those strips are wide enough.
- Ambient animation pauses while the tab is hidden, the window is in the background, after ten
  seconds without input, and for elements scrolled out of view (`src/lib/ambient.js`).
- If the first seconds of a visit run below about 33 fps, effects drop to Low once, with a
  notice, unless the person already chose a level.
- Themes tint the sky with a colour layer instead of a filter.
- The footer clock is its own small component; the app context is memoised.
- Account, legal, games and Customize code load on demand. React and Supabase are separate
  long-lived files, so a site update re-downloads only the app code.
- Minigames run their animation loop only while a round is running, the tab is visible and the
  game is on screen (`src/games/loop.js`).

## Results

Same machine, same fake data, 1280 × 900 unless noted, default settings (Normal effects).
"Reading" is the five seconds after ten seconds without input.

| Page | Idle fps before → after | Idle CPU ms/5 s before → after | Scroll fps before → after | Janky scroll frames (>50 ms) | Reading CPU after |
|---|---|---|---|---|---|
| Home | 18.8 → 60 | 5420 → 990 | 25.0 → 56.8 | 23 → 0 | 230 |
| Board | 15.3 → 60 | 5270 → 1860 | 15.5 → 60 | 48 → 0 | 210 |
| Thread | 30.6 → 60 | 5230 → 800 | 37.4 → 60 | 3 → 0 | 220 |
| Home, Low effects | – | 310 | 57.8 | 0 | 240 |
| Home, Night theme | – | 940 | 57.0 | 0 | 280 |
| Home, 1600 px (bubbles shown) | 42.5 → 43 | 5120 → 5040 | 53.4 → 56 | 1 → 0 | 260 |

At 1600 px the side strips have room for bubbles, and while they float the browser still works
hard in software rendering. They stop after ten seconds without input, and Low turns them off.

First load: the JavaScript fetched for the home page went from 155.5 kB to 153.2 kB
(compressed transfer). The app's own code is now a 28.9 kB file next to React (68.1 kB) and
Supabase (56.8 kB), which browsers can keep cached across releases. No console errors in any run.

## Not measured

- Real devices with a GPU, Firefox and Safari. Composited animations are much cheaper there.
- Network latency to the real Supabase project. The fake backend answers instantly.
