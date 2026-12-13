# Security audit, 13 December 2026

Scope: the whole repository at `e66563e` (SPA in `src/`, migrations and the edge function in `supabase/`, scripts, CI).
Method: Cloudflare `security-audit` attack classes and candidate gate, Trail of Bits `insecure-defaults`, `sharp-edges` and `fp-check`, and the Toshipon Supabase checklist, run by one reviewer instead of the skill's sub-agent fan-out. Each candidate was traced from its entry point to its sink and tested against a local PostgreSQL 16 with the real migrations applied. Nothing was run against the deployed Supabase project: its keys are not in the repository, so deployed settings are listed under "Needs validation".

## Attack surface

The browser talks to Supabase directly with the public key and the user's JWT. All authorization lives in Postgres: RLS, explicit grants, and `security definer` RPCs that call `internal.actor()`. The only server code is the `username-login` edge function.

| Method and path | Auth | Role or ownership check | Sink |
|---|---|---|---|
| GET `/rest/v1/categories`, `boards`, `profiles` | anon | RLS `using(true)` | tables |
| GET `/rest/v1/threads`, `posts`, `reactions` | anon | RLS hides soft-deleted rows | tables |
| GET `/rest/v1/bookmarks`, `follows`, `thread_reads`, `user_settings`, `notifications`, `conversation_members` | user | RLS `user_id = auth.uid()` | tables |
| GET `/rest/v1/conversations`, `messages` | user | RLS: caller is a member (and `hidden_until`) | tables |
| GET `/rest/v1/shouts`, `site_settings` | anon | RLS `using(true)` | tables |
| GET `/rest/v1/bans` | user | own row, or staff | table |
| GET `/rest/v1/reports`, `moderation_logs` | user | `internal.staff()` | tables |
| GET views `members`, `presence`, `discussions`, `board_stats`, `entries`, `shout_history`, `community` | anon | none; owner-rights views that filter in their own SQL | base tables, RLS skipped |
| GET view `inbox` | user | `c.user_id = auth.uid()` | owner-rights view |
| GET view `recycle_bin` | user | `internal.staff()` | owner-rights view |
| **INSERT/UPDATE/DELETE on any view** | **anon** | **none (finding 1)** | **base tables, RLS skipped** |
| POST `/rest/v1/rpc/search_forum` | anon | security invoker, so RLS applies | threads, posts, profiles |
| POST `rpc/preferences`, `rpc/edit_profile` | user | `actor()`; caller's own row; banned users rejected | user_settings, profiles |
| POST `rpc/new_thread` | user | `actor()`; `actor('moderator')` on staff-only boards | threads, posts |
| POST `rpc/reply` | user | `actor()`; thread not locked or deleted; quote in same thread | posts |
| POST `rpc/change_post` | user | `author = caller`; thread not locked | posts, threads |
| POST `rpc/react`, `rpc/tag_thread` | user | `actor()`; target visible | reactions, bookmarks, follows, reads, views |
| POST `rpc/send_message` | user | `actor()`; recipient is not the caller | conversations, messages |
| POST `rpc/inbox_action` | user | caller's own rows or membership | notifications, members, messages |
| POST `rpc/shout`, `rpc/report` | user | `actor()`; throttled | shouts, reports |
| POST `rpc/moderate` | moderator | moderators act on members only (ban and unban); nobody acts on admins or themselves | threads, posts, shouts, reports, bans, profiles |
| POST `rpc/manage` | admin | `actor('admin')` | categories, boards, site_settings |
| POST `rpc/login_email` | service_role only | execute revoked from anon and authenticated | auth.users |
| POST `/functions/v1/username-login` | none (`verify_jwt = false`) | Auth verifies the password | `login_email`, `/auth/v1/token` |
| `/auth/v1` signup, token, recover | Supabase Auth | provider settings | auth.users |
| Realtime on `messages`, `notifications`, `shouts`, `reactions` | user or anon | RLS per subscriber | publication |

## Confirmed vulnerabilities

### 1. CRITICAL where default API grants are on; not exploitable on production: anyone can write through views that skip RLS

Class: CWE-284 Improper Access Control / CWE-732 Incorrect Permission Assignment.

- **Location:** `supabase/migrations/20261212000200_accounts.sql:83` (`presence`), `20261212000300_forum.sql:81` (`board_stats`), `20261212000400_community.sql:95` (`shout_history`). None of the migrations revoke privileges on views.
- **Root cause:** views are owned by `postgres` and are not `security_invoker`, so reads and writes through them skip RLS on the base table. `presence`, `shout_history` and `board_stats` select from a single table, which makes them auto-updatable. The migrations grant SELECT but never revoke other privileges. Supabase's default privileges for the `public` schema give `anon` and `authenticated` ALL on every new table and view.
- **Attacker:** anyone with the public anon key, which ships in the JS bundle. No account is needed.
- **Reproduction (local PostgreSQL 16, all six migrations, Supabase default privileges, `set role anon`, no JWT):**
  ```sql
  insert into public.shout_history(author, body) values ('<admin uuid>', 'Forged shout posted as the admin');
  update public.board_stats set staff_only = false, name = 'Hijacked' where id = 2;
  delete from public.presence;
  ```
  Result: the forged shout is stored with the admin as author. "Announcements" was renamed and opened to members. `user_settings` went from 2 rows to 0. Because `members` inner-joins `presence`, every member then disappears from the directory and from post author cards. Over HTTP this is `POST /rest/v1/shout_history`, `PATCH /rest/v1/board_stats?id=eq.2` and `DELETE /rest/v1/presence?user_id=not.is.null` with only the `apikey` header. The anon caller also skips the rate limiter, because `internal.throttle()` returns early when `auth.uid()` is null.
- **Condition:** `docs/DATABASE.md` says automatic API grants are off on these projects. With grants off, only SELECT is granted and the attack fails, which was also verified locally. Nothing in the repository enforces that setting, and the Supabase CLI's local stack applies the default grants. Run this on the production and test projects to check exposure:
  ```sql
  select table_name, grantee, privilege_type from information_schema.role_table_grants
  where table_schema = 'public' and grantee in ('anon','authenticated')
    and table_name in ('presence','shout_history','board_stats') and privilege_type in ('INSERT','UPDATE','DELETE');
  ```
  Any row means the project is exploitable. TRUNCATE, REFERENCES and TRIGGER on a view cannot be used through the API: Postgres cannot truncate a view or reference one from a foreign key, and API callers cannot run `CREATE TRIGGER`.
- **Live result (13 December 2026):** the owner ran the check on the production project. `anon` and `authenticated` hold only TRUNCATE, REFERENCES and TRIGGER on the three views, with no INSERT, UPDATE or DELETE. The production site was therefore not exploitable. The defect is latent: it is live on any project or local stack that keeps Supabase's default grants.
- **Fix (applied):** `supabase/migrations/20261213000100_view_privileges.sql` revokes everything on every view in `public` from `public`, `anon` and `authenticated`. It then re-grants only SELECT and removes the schema's default grants for future objects. Verified locally under both grant settings: the three writes fail with `permission denied for view`, every read the app uses still works, private messages still work, and a new table or view gets no grants. Regression test: `tests/views.test.js`. It needs the live test project, so it has not been run.

No other candidate survived verification. The refuted candidates are listed below with the evidence that refuted them.

## Needs validation (no severity: decided by deployed settings)

1. **Username login brute force.** `supabase/functions/username-login/handler.js:31` calls `/auth/v1/token` from the server without forwarding the caller's IP. Supabase Auth limits sign-in attempts per IP, so this function may be limited by its own egress IP. That would either give no per-attacker limit or one lockout shared by everyone. Owner check on the test project: make 40 bad attempts against a test account and see whether a 429 arrives, and whether a normal login from another network fails at the same time.
2. **Auth settings.** The 10-character password rule exists only in the client (`src/lib/validate.js`); the Auth API accepts whatever the project minimum is (Supabase default: 6). Check Auth → Providers → Email for "Confirm email", the minimum password length, and leaked-password protection.
3. **Default grants** on the test project: the query in finding 1. Production was checked: not exposed.

## Refuted candidates (checked, not vulnerabilities)

- Mass assignment through `edit_profile` or `preferences`: they write fixed columns of the caller's own row. Direct `UPDATE profiles SET role` is denied (no table grant).
- IDOR on private messages: a third account saw 0 messages, conversations and inbox rows, and `inbox_action('read')` on another conversation changed nothing.
- Moderator escalation: a moderator banning an admin, promoting a member or resetting a profile was denied, as was a member calling `moderate` or `manage`.
- Posting to staff-only boards: `new_thread` was denied. Replies there are allowed by design (the UI also only hides "new thread").
- Editing another member's post: denied. A banned user writing: denied by `actor()`.
- Soft-deleted content: hidden from `posts`, `entries`, search and members' `recycle_bin`; visible to moderators.
- XSS: markdown-it runs with `html: false`, links are limited to http(s), and DOMPurify is the last step with a tight allowlist. Every dynamic `href` starts with a hard-coded `#`. The YouTube `postMessage` handler checks both origin and `event.source`.
- Username enumeration through the login function: usernames are public in the member directory anyway.
- Secrets: none in the tree or in git history. The seed password is random and kept in an ignored file. `vite.config.js` refuses to build with a key whose role is not `anon`.
- `npm audit`: 0 known vulnerabilities (production and dev).
- CI: manual trigger, `main` only, minimal permissions, `persist-credentials: false`, no untrusted values interpolated into scripts.

## Hardening notes

- Pin GitHub Actions to commit SHAs instead of tags.
- `img-src https: http:` lets any poster's image record the IP of each viewer. Consider an image proxy, or https only.
- GitHub Pages cannot send `frame-ancestors` (a meta CSP cannot set it). Browser storage partitioning leaves a framed copy without the session, which limits clickjacking.
- The Supabase Security Advisor will list the views as "security definer views". That is intended: each one filters its own rows, and after the fix they are read-only.
