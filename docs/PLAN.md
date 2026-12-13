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
