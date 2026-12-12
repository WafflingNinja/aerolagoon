---
description: Set up, then build all of AeroLagoon in one run
---
You are building AeroLagoon, a Frutiger Aero community forum, in this folder. Work through every phase below in order.

## Phase 0: Read
Read AGENTS.md, PROMPT.md, docs/PLAN.md and every file in docs/. The amendments at the top of PROMPT.md override the original specification. If docs/BLOCKED.md exists, retry what it lists.

## Phase 1: Setup (the only point where you wait for me)
Skip this phase if docs/DECISIONS.md says setup is done.

1. Skills: list those you can already see. Look for others under ~/.claude/skills and ~/.claude/plugins (files named SKILL.md). Propose only ones useful here: frontend design, web guidance, planning, code review, README writing. Skip anything whose license does not allow copying, and anything that depends on Claude-only tools.
2. MCP servers: propose what the project needs, for example Serena for code navigation and Playwright for browser testing. For each give the exact command, where it downloads from and what access it gets.
3. Check the tools needed: node, npm, git, the Supabase CLI login, and that .env.local and .env.test.local contain the expected variable names. Never print their values.
4. Show me the list of files you would copy, the exact change to ~/.config/opencode/opencode.json, and anything missing. Then wait for my answer. Change nothing outside this folder without my "yes". If I say "no" or "skip", go on without them. Back up opencode.json first.
5. After the changes, check that they load. If a restart is needed, tell me to restart and run /buildall again. Record the outcome in docs/DECISIONS.md.

## Phase 2: Build
Do every unticked stage in docs/PLAN.md, 1 to 7, without pausing between them. For each:

1. Read its file in docs/stages/ and load any relevant skill.
2. Build it completely: no placeholders, TODOs, mock data posing as real data, or dead buttons.
3. Run its "Done when" checks and fix what fails.
4. Commit locally, tick it in docs/PLAN.md, and continue immediately.

Apply migrations and seed data to the TEST project only. Its credentials are in .env.local and .env.test.local.

## Phase 3: Verify
1. Run the whole test suite and every check in docs/TESTING.md.
2. If a browser tool is available, check desktop, tablet and mobile sizes, both themes, and the console.
3. Compare the result against section 18 of PROMPT.md, line by line.
4. Fix what fails, then write docs/TEST_REPORT.md, including what was not run.

## Phase 4: README
Make README.md beautiful and honest: banner, badges, features, real screenshots (only if you can actually take them), architecture diagram, setup, deploy, limitations. Its claims must match the test report.

## Rules for the whole run
- Decide ordinary choices yourself and note them in docs/DECISIONS.md.
- If something is blocked (missing credential or tool, or a check still failing after a few attempts), record it in docs/BLOCKED.md and continue with everything that does not depend on it. Do not tick a stage whose checks did not pass.
- Do not get around a denied permission or weaken a security rule or test to make something pass.
- Never print or commit secrets.
- Write normal, clear English.
- My API budget is limited: read only what you need and do not rewrite unchanged files.
- Do not create the GitHub repository, push, deploy, or touch the live Supabase project without my approval.

## End
Stop only when all possible work is done. Report: finished, failed, not tested, blocked. Then ask whether to create the public repository and deploy.
