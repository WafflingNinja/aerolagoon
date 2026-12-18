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
- [x] `20261215000100_customization_and_games.sql` is applied to `aerolagoon-test` and live, and its SQL checks pass on a local Postgres. `tests/games-db.test.js` has not been run against `aerolagoon-test` yet: on 15 December the cloud session's network did not allow that project's address.

## Second outside review (14 December 2026)

Read-only assessment of the live site. Checked against both projects through the Management API: neither has `20261216000100_hardening.sql` applied, live runs `username-login` version 2 (before the origin allowlist), and the live Pages build predates the image fix. Most findings are that deployment gap.

- [x] Login throttle: `public.login_gate()` (`20261217000100_login_throttle.sql`) limits username logins per username and per address; the function answers 429 and the form says to wait. Checked on a local Postgres with `tests/sql/login_throttle.sql`.
- [x] Clickjacking: the app will not start inside a frame.
- [x] Privacy policy: external images are links now, login attempts are kept one day, Cloudflare Turnstile is listed.
- Password policy: already enforced by Auth on live (10 characters, mixed case, digit). No change.
- Score plausibility and "remember me" storage: accepted as documented trade-offs.
- [x] Deployed on 15 December 2026 with the owner's approval. The SQL checks for `20261215000100`, `20261216000100` and `20261217000100` passed on a local Postgres. Both migrations were applied to `aerolagoon-test`, then to live, and the function bodies match between the two. `username-login` version 3 is live. A preflight from another origin gets no `Access-Control-Allow-Origin`, the live site's origin does, and a failed username login is recorded by `login_gate()` with the visitor's address. The Pages build was already current with `main`, so it was not rerun.
- [x] `20261218000100_rls_auto_enable_grants.sql`: guests and members can no longer call Supabase's own `rls_auto_enable()` event-trigger function through the API. Applied to both projects; the event trigger still runs.
- Leaked password protection (HaveIBeenPwned) needs a Supabase Pro plan, so it stays off.
- [ ] Owner settings: turn on email confirmation after setting up custom SMTP, and add the Turnstile key (`docs/SETUP.md`).
- [ ] Realtime: confirm on `aerolagoon-test` with two members and a guest socket that private messages and notifications reach only their members.

## Donations (December 2026)

- [x] Optional donations to the site's operator through any external platform, switched on by `VITE_DONATE_URL` (see `docs/SETUP.md`). Footer link, closable sidebar panel, and Privacy Policy and Terms paragraphs that appear only when it is set. Donating unlocks nothing.
- [x] Bitcoin: `VITE_BITCOIN_ADDRESS` shows a receiving address with Copy and Open in wallet buttons, and legal text that Bitcoin payments are public and cannot be reversed.
- [ ] Owner: set `VITE_DONATE_URL` and/or `VITE_BITCOIN_ADDRESS` as repository variables, then run the Pages workflow on `main`.

## Raid of 17 December 2026

A script and a few accounts registered the same day and flooded the forum: one account wrote 194 threads and 545 shouts in about an hour, others posted repeated flag spam, and there was one racist and one homophobic message. Eight accounts were banned on the live project and their threads, replies and shouts were removed (threads and replies are soft-deleted and can be restored; shouts are deleted).

- [x] `20261218000200_newcomer_limits.sql`: new members cannot post for 30 minutes, have a much smaller per-minute allowance for 24 hours, and cannot repeat the same text within 10 minutes for 7 days. Moderators, admins, the house account, bots and database jobs are exempt. Checked on a local Postgres with `tests/sql/newcomer_limits.sql`. Applied to `aerolagoon-test` and live on 17 December 2026 (the four `newcomer_*` triggers are enabled on both). Its behaviour was checked only on the local Postgres: the test project's `internal.registration_guard()` refused a throwaway account, so there was no live check with a real new member.
- [ ] Owner: add the Turnstile key and turn on email confirmation (`docs/SETUP.md`). Without a CAPTCHA a script can still register accounts faster than people can ban them.
- [x] About and security page (`/about`, footer link "About and security"): why AeroLagoon is a custom build, that it was made with AI help, what protects members' data, and what is not done yet (no professional audit, hosting header limits, leaked-password check off). Written after the Reddit thread, where the same worries came up repeatedly. Every claim on it comes from `docs/SECURITY.md` and `docs/PLAN.md`; update it when those change. Checked: lint, unit tests, a production build with the page prerendered and in the sitemap, and a browser render against the mocked backend with no console errors.
- [ ] Next from the Reddit feedback: username and slur filter, a feedback thread, an email digest to bring members back.
- [x] `20261218000300_filters_and_lockdown.sql`: a flood filter (8 or more repeats of the same 1–12 characters) for accounts under 7 days, and a `lockdown` switch for accounts under 24 hours (`docs/SECURITY.md` has the commands). Checked on a local Postgres with `tests/sql/filters_and_lockdown.sql`. Not yet applied to live. A first version also had a word filter; it was removed because the automatic moderation already in the databases does that, and `aerolagoon-test` was cleaned to match. Known gap: a long repeating phrase of more than 12 characters is not caught by the flood filter; the repeat rule and the limits catch it instead.
- [ ] Move the automatic moderation (`internal.automod_*`, `registration_guard`) into `supabase/migrations`, so the repository describes what the live projects actually run.

