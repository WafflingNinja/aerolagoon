# Testing

Run against `aerolagoon-test` only.

- Vitest for API and permission tests with three accounts: A, B (members) and M (moderator).
- Browser checks at 1280px, 768px and 375px; console must be clean.

## Offline checks (no test project needed)
- `npm run test:unit`: unit tests, including the minigame rules (a perfect simulated player must stay under the database score limits), the look settings and profile rendering.
- `npm run lint`: Prettier.
- `npm run perf` and `npm run play` against `npx vite preview` with a placeholder Supabase URL: performance numbers and a scripted play-through of every game, both with the fake backend in `scripts/mock-supabase.mjs`. See `docs/PERFORMANCE.md`.
- Database functions without a project: start a throwaway local Postgres, apply `tests/sql/local-prelude.sql`, then every migration (skip the `create extension pg_cron` line), then run `tests/sql/customization_and_games.sql` and `tests/sql/hardening.sql` and `tests/sql/login_throttle.sql` and `tests/sql/newcomer_limits.sql` and `tests/sql/filters_and_lockdown.sql` and compare each error with the comment on its line.

## Must pass
- Register, duplicate username and email rejected, login, wrong password, logout.
- A posts, B replies, A is notified; both see the same reaction counts.
- B cannot edit or delete A's post, or set own role, through direct API calls.
- A third account cannot read A and B's messages.
- Banned user cannot create anything.
- Script and HTML injection render as text; SQL-like input is stored literally.
- Rate limits trigger.
- New: `tests/games-db.test.js` checks look settings, score timing and profile decoration against the test project.

Record results in `docs/TEST_REPORT.md`, including what was not run.
