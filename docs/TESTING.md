# Testing

Run against `aerolagoon-test` only.

- Vitest for API and permission tests with three accounts: A, B (members) and M (moderator).
- Browser checks at 1280px, 768px and 375px; console must be clean.

## Must pass
- Register, duplicate username and email rejected, login, wrong password, logout.
- A posts, B replies, A is notified; both see the same reaction counts.
- B cannot edit or delete A's post, or set own role, through direct API calls.
- A third account cannot read A and B's messages.
- Banned user cannot create anything.
- Script and HTML injection render as text; SQL-like input is stored literally.
- Rate limits trigger.

Record results in `docs/TEST_REPORT.md`, including what was not run.
