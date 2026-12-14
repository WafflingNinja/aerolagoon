# AeroLagoon test report

**12 December 2026 · Local verification against `aerolagoon-test`, followed by the approved release.**

## Live release checks

[GitHub Actions published the site successfully](https://github.com/WafflingNinja/aerolagoon/actions/runs/49034791797) from commit `0008080a95e06b9f644ddee77ab12654020d60f9`. The [public HTTPS URL](https://wafflingninja.github.io/aerolagoon/) and its JavaScript entry both returned HTTP 200. The published CSP and client configuration matched the live project. The entry contained none of the local test credentials or demo identities checked.

Two independent signed-out Chromium sessions at [1280px](../assets/production-1280.png) and [375px](../assets/production-375.png) loaded all ten boards and reported zero members, threads, posts and online users. Both opened an empty board and navigated to registration and login. No overflow, console errors, console warnings, HTTP errors or uncaught exceptions were detected on those paths. All observed Supabase requests went to the live project. No signup was submitted and no member content was created on live.

The live project was empty before migration. The CLI applied six migrations and zero seed scripts. Catalog checks found RLS on 20 of 20 public tables and four Realtime tables. Public reads returned four categories, ten boards, zero profiles, zero threads, zero posts, zero reactions and zero shouts. Auth had no accounts. The active `username-login` function answered preflight and rejected a malformed request. Email confirmation remains enabled. The Auth site URL and redirect allowlist match the Pages address, and the password policy requires ten characters, uppercase and lowercase letters and a digit. A live build passed the credential and project-target checks; the same check rejected a test build supplied with live expectations.

## Results

| Check | Result | Evidence |
| --- | --- | --- |
| `npm run migrate:test` | Passed | The authenticated CLI matched the test project name to the URL in `.env.local`. Six migrations were applied incrementally. Anonymous reads returned four categories and ten boards. All 20 public application tables had RLS enabled in the Postgres catalog. |
| `npm run seed:test` | Passed | After removing temporary test accounts and their content, readback showed 8 members, 20 threads, 80 posts, 80 reactions, 6 shouts, 2 conversations, 4 messages, 144 notifications and 1 report. Counts describe this run only. |
| `npm run build` | Passed | Vite produced `dist/` with the `/aerolagoon/` base. A production preview opened in Chromium. The build contained none of the test or demo secret values checked and no `service_role` marker. |
| `npm test` | **6 of 7 passed** | The final five-file Vitest run failed only on public signup: `over_email_send_rate_limit`. All three authentication tests had passed together during stage 2. The project still requires confirmation. |
| `npm run browser:test -- --capture` | Passed | Chromium completed 60 layout combinations with zero reported console warnings/errors, page errors or horizontal overflow. Six home screenshots were saved under `assets/`. |
| `npm run browser:test -- --firefox` | **Failed console assertion** | Firefox completed all 60 combinations without detected layout overflow. It rejected a Cloudflare `__cf_bm` cookie on the hosted Realtime WebSocket response. No application exception was recorded. The assertion was kept intact. |
| `node scripts/journey.mjs` | Passed | Two isolated Chromium sessions used separate temporary member accounts and the real database. The journey ran through login, profile and presence changes, thread creation, bookmark, follow, live reaction, quoted reply, notification navigation, edit, delete, two-way messages and a cross-session shout. No console errors were reported. |
| Formatting and dependencies | Passed | Prettier checked project code, scripts, tests, HTML and Edge sources. `npm audit` reported zero known vulnerabilities at test time. |

## Required scenarios

- **Accounts:** Public signup and profile creation passed before confirmation email limits intervened. The hosted admin API rejected duplicate email and case-insensitive username attempts. The other tests used confirmed accounts created through the admin API. Email/password login, incorrect-password rejection, the local username handler, session revocation and a failed refresh after logout passed. A read-only SQL query checked the bcrypt prefix without retrieving hashes into the test output. No anonymous or member role had access to the username-to-email lookup in the tested flows. The confirmation email was not opened.
- **Forum:** A created a thread. B read the original body, replied, edited and deleted the reply. A removed the thread. The API rejected unauthorized edits and deletes. Separate reads verified persisted reaction counts, idempotent duplicate requests, switching and removing reactions, bookmarks, follows, read state, one view per reader, and full-text search.
- **Community:** A received notification, message and shout events through a real Realtime subscription. A and B saw the same reaction totals, exchanged messages and could read both shouts and replies. A third account with moderator permissions could not read their messages or inbox. Removing a conversation for one participant kept the other participant's copy. A separate browser journey followed a quote notification to its post.
- **Permissions:** Anonymous and regular callers could not perform tested admin or moderation operations. A member could not write the role column. Moderators could not promote a user or ban an administrator. Locking prevented replies. The moderator pinned, moved, removed and restored a thread, handled a report and banned/unbanned a member. The administrator promoted and demoted a member and created, edited and removed temporary directory entries. Member reads of reports and the recycle bin returned no rows. Moderator audit entries were present.
- **Bans and limits:** A banned member was rejected for a thread, reply, message, shout, report, bookmark and profile change. Eight shouts were accepted in a minute and the ninth was rejected. The confirmation email quota was also observed. Other individual rate-limit thresholds were not load-tested.
- **Injection and request isolation:** Vitest checked escaped raw HTML, script and event-handler text, invalid links, data images and protocol-relative links. The browser editor preview rendered Markdown without a script element. SQL-like input was read back literally. Anonymous and cross-account calls were rejected. The static client sends bearer tokens; there is no cookie-based application session or CSRF token endpoint.

## Browser coverage

The matrix used 1280 × 900, 768 × 900 and 375 × 812 in Day and Sunset. Each browser exercised home, registration, login, board, discussion, report dialog, profile, admin dashboard, private conversation and empty bookmarks. Additional checks covered the directory, search highlighting, settings, notification history, a missing route, mobile navigation, minimize/restore, maximize/restore, widget dismissal/reopening, Escape focus restoration, preview and logout. These were browser viewport emulations. Selected captures were visually inspected; automated overflow assertions do not establish visual perfection or WCAG conformance.

Issues fixed during verification included authenticated Realtime delivery, ambiguous report resolution SQL, a notification join with two profile foreign keys, signed-in navigation wrapping, and returning from a deleted reply to its thread.

## Section 18 acceptance review

| Requirement, in specification order | Finding |
| --- | --- |
| Application starts successfully | Passed for local development and static preview. |
| Database initializes correctly | Passed on the test project. |
| Database persists across restarts | Data survived new clients and Vite restarts. A managed Postgres restart was not performed. |
| Users can register | Passed during the stage run; blocked on the later email quota. Confirmation delivery was not verified. |
| Users can log in and log out | Passed for email and locally served username login. Hosted username login was not deployed. |
| Profiles can be viewed and edited | Passed through UI and API. |
| Avatars can be changed | Passed. |
| Online statuses work | Online, Away, Busy and hidden presence passed. Idle expiry was not timed. |
| Users can create threads | Passed. |
| Users can reply | Passed, including a quoted reply. |
| Users can edit and delete their own posts | Passed. |
| Moderation permissions work server-side | Passed for the tested member, moderator and administrator operations. |
| Reactions work and persist | Passed across two accounts and independent reads. |
| Search returns real database results | Passed for a unique post term and browser search. Not every sort order was exercised. |
| Notifications work | Passed for tested reply/quote, reaction and message delivery. |
| Private messaging works | Passed, including participant isolation. |
| Shoutbox updates across accounts | Passed in API and independent browser sessions. |
| Reports can be submitted and reviewed | Passed through the API; the browser opened the report dialog and staff queue. |
| Theme switching works | Passed for both themes and stored member preferences. |
| Mobile layout works | Passed at 375px on the inspected screens. |
| All navigation links work | Main routes exercised; no exhaustive traversal of all generated links. |
| All buttons have real functionality | Core actions exercised; not all destructive and secondary controls were clicked. |
| Security tests pass | Tested access, sanitization, rate limits and isolation passed. This is not a complete security audit. |
| No critical console errors | Chromium was clean. Firefox had the provider cookie error described above. |
| No unfinished features | Not certified. See the open checks and unverified release paths. |
| README contains complete setup instructions | Written and reviewed against the commands used here. A new operator did not repeat them on a fresh machine. |
| Demo environment works | Passed with the guarded test seed and local login handler. |

## Not run

No live two-account smoke test, successful hosted username sign-in, managed database restart, real-device or screen-reader session, comprehensive contrast audit, prolonged disconnect recovery, audible sound inspection or load test was performed. See [open checks](BLOCKED.md) for follow-up.

## Community launch: house account, bots and activity (13 December 2026)

**Run locally only. Nothing was run against `aerolagoon-test` or the live project**, because this environment had no test credentials and no Supabase CLI login.

- **Migrations:** All twelve migrations applied in order to a local Postgres 16. A small stand-in provided the parts of Supabase they use: the `auth.users` table, `auth.uid()`, the API roles, the Realtime publication and a stub `cron.schedule`. The stand-in is an approximation. Hosted Auth columns, pg_cron itself and Supabase's grants were not exercised.
- **Bot behaviour:** 30 SQL checks passed on a fresh database. They covered: welcomes for an intro thread, a first thread in another board, and a reply-only member (private notification); no welcome for a member whose first thread was older; no second welcome; at most five per run and ten per hour; the trigger refusing the eleventh bot post in an hour; one question a day, in the prompt's board, with no prompt repeated; the slowdown after three unanswered questions and the return to daily after a member reply; no digest with fewer than three active threads, one digest a week, with correct counts and escaped titles; disabled and banned bots stay quiet; `run_bot` refused for `anon` and `authenticated` and allowed for `service_role`; system accounts offline and left out of the member total. The rules for accounts were also checked: reserved usernames are rejected, signed-in role changes into or out of `staff`/`bot` are refused, and messages to the house account are refused and leave no conversation behind.
- **Unit tests:** `activity`, `accounts`, `render`, `emoticons` and `legal`: 9 of 9 passed. The new render test confirms that in-site links such as `#board/3` survive and that other fragments are dropped.
- **Browser:** Chromium at 1280px and 375px ran the dev build against PostgREST 13.0.4 on the local database, in two states: launch day (only starter threads) and with activity (19 members, bots run). Checked: the guest hero and its single Join action, the guest bar on inner pages, Staff and Bot badges in every list, the bot profile note, widgets hidden at launch and shown with real counts later, the empty board call to action, and the in-site links in the guide. The console was clean apart from Realtime, which was not connected in this setup. Screenshots were for this check only and are not committed.
- **Not run:** `tests/system.test.js` and `tests/bots.test.js` against `aerolagoon-test`; pg_cron on Supabase; signed-in browser flows (posting, the empty-state "Start a thread" button); Firefox; Sunset theme screenshots.

## Performance, Customize, minigames and profiles (14 December 2026)

**Run locally only. Nothing was run against `aerolagoon-test` or the live project**, because this environment had no test credentials (`.env.local` is missing).

- **Unit tests:** `npm run test:unit`: 30 of 30 passed (17 new). They include a simulated perfect Lagoon Glide player over three minutes and a perfect Pop Rush player, both staying under the database score limits; a GF(2) solver proving 30 consecutive Daily Bloom puzzles are solvable; look settings rejecting unknown values; and profile mood lines rendering as text.
- **Migration:** all 13 migrations applied to a local Postgres 16 with the stand-in in `tests/sql/local-prelude.sql`. `tests/sql/customization_and_games.sql` passed every expectation: unknown look keys dropped, direct writes and reads of scores, rounds and styles refused, an impossible score refused straight after a round starts, a too-high score refused after 20 seconds and an allowed one saved once, unknown games refused, mood control characters stripped, locked banners, duplicate sections, bad accents and long moods refused, guests able to read leaderboards and styles but not call the functions. The round rate limit stopped the 21st round in a minute, and banned members could not save looks or decorations.
- **Browser:** Chromium against the built site with the fake backend (`npm run play`): every game started, ran and ended (Glide until the dolphin ran out of lives, Pop Rush for its 30 seconds, Shell Match through all eight pairs, one Daily Bloom move), the Customize dialog changed the theme and saved it, and a profile rendered with banner, badges and scores. No console errors. Performance numbers are in `docs/PERFORMANCE.md`.
- **Not run:** `tests/games-db.test.js` and the other integration tests against `aerolagoon-test`; signed-in saving of looks, scores and decorations against a real project; Firefox and Safari; real phones; screen readers on the games (Pop Rush and Lagoon Glide are pointer and keyboard games with no screen-reader equivalent).
