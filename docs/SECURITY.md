# Security

The browser is hostile. Every rule below is enforced in the database.

- RLS policies for select, insert, update and delete on each table. No policy means no access.
- Views run with the owner's rights and skip RLS: grant them SELECT only, never INSERT, UPDATE or DELETE. Simple views are auto-updatable, so a broad grant becomes a write path around RLS.
- Column protection: users cannot write `role`, counts, rank or ban state (revoke column grants).
- `security definer` functions set `search_path = ''` and check `auth.uid()` and role first.
- Banned users are blocked by a shared `is_banned()` check in insert and update policies.
- Locked threads reject new posts in policy, not only in the UI.
- Private messages: readable only by conversation members. Test with a third account.
- Rate limits by trigger: posts, threads, shouts, messages, reports.
- Length limits as CHECK constraints.
- Markdown: raw HTML off, DOMPurify on output, links limited to http(s) and this site's own routes. Images from other sites are shown as links and never loaded on their own, so a post cannot carry a tracking pixel that logs readers' IP addresses. The page's CSP allows images only from the site itself and `data:`.
- Free text (thread titles, posts, messages, shouts, report reasons) must contain something visible: `internal.has_text()` rejects text made only of white space, zero-width, format or other invisible characters.
- `public.posts` has no INSERT policy. Members have no INSERT privilege either; replies go through `public.reply()`, which checks locks and deletion.
- The `username-login` function looks up the email through `public.login_gate()`, which records each attempt and refuses (HTTP 429) after 10 attempts for one username or 30 from one client address in 15 minutes. Unknown usernames count the same, so the answer does not reveal whether an account exists. Records are deleted after a day. Auth's own limits cannot do this job, because every username login reaches Auth from the function's address. Email login goes straight to Auth and uses Auth's limits.
- The app refuses to start inside a frame and shows a link instead, against clickjacking. GitHub Pages cannot send `X-Frame-Options` or `frame-ancestors`, and a meta CSP ignores `frame-ancestors`.
- The `username-login` function answers browsers only from the origins in its `ALLOWED_ORIGINS` secret (comma-separated). Without the secret, it allows the live site and the local dev servers.
- Auth settings on the live project, checked through the Management API on 14 December 2026: password at least 10 characters with lower case, upper case and a digit (the server enforces this, not only the form). Email confirmation is off (`mailer_autoconfirm`), so an address is not proven at sign-up; see `docs/SETUP.md` for turning it on. CAPTCHA is off until the Turnstile key is set.
- Response headers: GitHub Pages sends HSTS but cannot send `X-Content-Type-Options`, `Permissions-Policy` or a CSP header. A CDN in front of Pages would be needed for those.
- CSP meta tag restricting scripts to self and connections to the Supabase project.
- Before every push, search the diff and build output for `service_role`.
- Bots run as pg_cron jobs inside the database, never through the API, and a trigger caps their posts. The service role alone may call `run_bot`. Staff and bot accounts cannot sign in or receive messages, and signed-in requests cannot change their roles. See `docs/BOTS.md`.
- Customization values are names from fixed lists, checked in the browser (`src/lib/look.js`) and again in the database. No colour, URL or CSS typed by a member reaches a style attribute. Mood lines are stored and shown as plain text.
- Minigame scores are saved only through `start_game()` and `submit_score()`. The round time is measured by the database, so a score above what is possible in that time is refused. A determined player can still script a game in their own browser; the limits only stop impossible numbers.
- New accounts are limited (`20261218000200_newcomer_limits.sql`): no posting for 30 minutes, a small per-minute allowance for 24 hours, and no repeating the same text within 10 minutes for 7 days. Moderators, admins, system accounts and database jobs (where `auth.uid()` is null) are exempt.
- Flood filter (`20261218000300_filters_and_lockdown.sql`): accounts younger than 7 days cannot post a long text with 8 or more repeats of the same 1–12 characters. Older accounts are not checked.
- Automatic moderation runs in the databases (`internal.automod_*`: word filter for usernames, bios and posts, automatic bans after repeated hits, and bans for accounts made from the network or email of a banned account). It was added directly to the test and live projects on 17 December 2026 and its SQL is **not yet in `supabase/migrations`**, so a project rebuilt from the migrations would not have it.
- Lockdown switch: `update internal.flags set on_ = true where name = 'lockdown'` stops every account younger than 24 hours from posting until it is set back to false. Use it during a raid.

