# Plan and progress

Do the stages in order. Each one ends with working, committed software. If time runs out, list unfinished stages in the README as not done.

- [x] 1. Foundation: `stages/01-foundation.md`
- [ ] 2. Authentication and profiles: `stages/02-auth.md` — registration rerun hit the hosted email quota.
- [x] 3. Forum engine: `stages/03-forum.md`
- [x] 4. Community: `stages/04-community.md`
- [x] 5. Moderation and admin: `stages/05-moderation.md`
- [ ] 6. Visual polish and accessibility: `stages/06-polish.md` — Firefox console check remains open.
- [ ] 7. Test, deploy, README: `stages/07-ship.md` — [published](https://wafflingninja.github.io/aerolagoon/) and verified as a guest. The live two-member smoke test needs confirmed accounts.

The design system starts in stage 1, not stage 6.

## Fixes after release

- Registration and login hardening: precise error messages, email-link handling, forgot and reset password, consent and age checkboxes, session stored in one place. Legal pages added. Verified in the browser against a mocked Supabase; not yet exercised against the live project.

## Community launch (December 2026)

Make the empty forum feel active without inventing anyone. Every account says what it is.

- [x] 1. House account and starter threads: `AeroLagoon` (role `staff`, Staff badge) cannot sign in or receive messages. 13 starter threads across all four categories, including a pinned guide and a pinned introductions thread. Names that look official or end in "bot" are reserved.
- [x] 2. Transparent bots: LagoonBot (welcome), BubbleBot (daily question, 64 prompts) and TideBot (weekly digest), run by pg_cron inside the database with a per-bot hourly and daily cap enforced by a trigger. See `docs/BOTS.md`.
- [x] 3. Visible activity: Newest members, Active this week (member posts in the last seven days only), and the existing widgets now exclude the house account and bots. Each widget has a minimum real count in `src/lib/activity.js` and stays hidden below it.
- [x] 4. First visit: guest welcome on the home page with one Join action (the header says Join too), a dismissible guest bar on inner pages, and empty states that invite the first thread, reply or shout.

Applied to `aerolagoon-test` and live on 13 December 2026.

## Moderation (December 2026)

- [x] Timed bans with a message: moderators choose a length (1 hour to 30 days, permanent, or a chosen date) and write a message the member sees on every page while banned. Bans that run out are removed every five minutes by pg_cron. Applied to `aerolagoon-test` and live on 14 December 2026.
- [x] CAPTCHA: Cloudflare Turnstile on sign-up, log-in and password reset, switched on by the `VITE_TURNSTILE_SITE_KEY` variable (see `docs/SETUP.md`). The `username-login` function passes the token on to Auth.

## Speed, Customize and the arcade (December 2026)

- [x] Lag measured and fixed: live backdrop blur and never-ending ambient animation were the causes. Before and after numbers in `docs/PERFORMANCE.md`.
- [x] Customize: themes (Day, Sunset, Night, Aurora, Mint), accent colours, backgrounds, effects levels including off, text size, density and pointers. Saved on the device and, for members, in their account.
- [x] Profiles: banner, colour, mood line, section order, featured game, badges and game scores.
- [x] Lagoon Arcade: Lagoon Glide, Pop Rush, Shell Match and Daily Bloom with leaderboards checked by the database, achievements and secrets.
- [ ] Apply `20261215000100_customization_and_games.sql` to `aerolagoon-test`, run `tests/games-db.test.js`, then apply it to live (needs the owner's approval). Until then the site works, but leaderboards say they are unavailable, looks are kept on the device only and profile decorations cannot be saved.

## Second outside review (14 December 2026)

Read-only assessment of the live site. Checked against both projects through the Management API: neither has `20261216000100_hardening.sql` applied, live runs `username-login` version 2 (before the origin allowlist), and the live Pages build predates the image fix. Most findings are that deployment gap.

- [x] Login throttle: `public.login_gate()` (`20261217000100_login_throttle.sql`) limits username logins per username and per address; the function answers 429 and the form says to wait. Checked on a local Postgres with `tests/sql/login_throttle.sql`.
- [x] Clickjacking: the app will not start inside a frame.
- [x] Privacy policy: external images are links now, login attempts are kept one day, Cloudflare Turnstile is listed.
- Password policy: already enforced by Auth on live (10 characters, mixed case, digit). No change.
- Score plausibility and "remember me" storage: accepted as documented trade-offs.
- [ ] Deploy (needs the owner's approval): apply `20261216000100` and `20261217000100` to `aerolagoon-test`, run the SQL checks, apply to live, then deploy `username-login`, then run the Pages workflow on `main`. Confirm that an evil-origin preflight gets no `Access-Control-Allow-Origin`.
- [ ] Owner settings: turn on email confirmation after setting up custom SMTP, and add the Turnstile key (`docs/SETUP.md`).
- [ ] Realtime: confirm on `aerolagoon-test` with two members and a guest socket that private messages and notifications reach only their members.

## Donations (December 2026)

- [x] Optional donations to the site's operator through any external platform, switched on by `VITE_DONATE_URL` (see `docs/SETUP.md`). Footer link, closable sidebar panel, and Privacy Policy and Terms paragraphs that appear only when it is set. Donating unlocks nothing.
- [x] Bitcoin: `VITE_BITCOIN_ADDRESS` shows a receiving address with Copy and Open in wallet buttons, and legal text that Bitcoin payments are public and cannot be reversed.
- [ ] Owner: set `VITE_DONATE_URL` and/or `VITE_BITCOIN_ADDRESS` as repository variables, then run the Pages workflow on `main`.
