# AeroLagoon: agent instructions

## Read first
1. `PROMPT.md`: full specification. Its amendments override the original text.
2. `docs/PLAN.md`: stage order and current progress.
3. The stage file in `docs/stages/` for the work at hand.

| Topic | File |
|---|---|
| Architecture | `docs/ARCHITECTURE.md` |
| Database | `docs/DATABASE.md` |
| Security | `docs/SECURITY.md` |
| Visual design | `docs/DESIGN.md` |
| Testing | `docs/TESTING.md` |
| Deployment | `docs/DEPLOY.md` |
| Accounts and keys the owner must provide | `docs/SETUP.md` |

## Rules
- Write normal, clear English in code, commits and docs (no compressed "caveman" style).
- Never commit secrets. Only the Supabase URL and anon key may reach the frontend.
- Ask before creating the GitHub repository, pushing, or deploying.
- Do not claim anything works unless you ran it. No fake screenshots or statistics.
- Load any relevant available skill before a stage.
- Work stage by stage: finish the "Done when" list, commit, update `docs/PLAN.md`. With `/buildall`, continue to the next stage without asking.
- The API budget is limited: read only the files you need, do not regenerate unchanged files.
