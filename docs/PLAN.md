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

Not yet applied to `aerolagoon-test` or live; the owner must approve the database push. Verified on a local Postgres 16 with a minimal Supabase stand-in, not yet on `aerolagoon-test` (no test credentials in this environment). `tests/system.test.js` and `tests/bots.test.js` cover it once they are available. pg_cron was stubbed locally, so the schedules themselves are untested until the migration reaches the test project.
