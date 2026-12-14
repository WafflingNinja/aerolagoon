# Decisions

The owner approved creating `WafflingNinja/aerolagoon`, pushing and publishing without demonstration data. The live project name and URL matched an empty project. Only schema and board-directory migrations were applied. Keep test credentials, fixtures and seed execution separate. The public history uses GitHub's private noreply address. The release scanner checks the built site for credentials and unexpected Supabase targets, distinguishing the SDK's literal paired prefix comparison from an actual secret.

`npm run dev:test` serves the username-login handler on loopback only, with an exact same-origin check. It uses the same project-name guard as the migrations. Production builds call the Supabase Edge Function. The demo script stores a random password in a mode-0600 ignored file, rather than publishing a credential. The demo labels identify the seeded users and each seeded thread has a demonstration description.

Use Chromium for repeatable viewport tests alongside Firefox inspection. Firefox reports a rejected `__cf_bm` cookie from the Supabase WebSocket handshake. That cookie belongs to the upstream provider. Keep the real WebSocket connection and report the console finding.

Thread views count distinct signed-in readers, not refreshes or anonymous requests. The editor uses `~~text~~` for underline and stores quotes as references so deleted posts are not reproduced. User-facing writes use explicit RPCs with checked identity; direct writes are denied to browser roles. The read-only presence and activity views project public fields and exclude deleted content.

Setup is done. With the owner's approval, I backed up the global OpenCode configuration, added Playwright MCP, installed its Firefox browser and copied the four licensed skills (frontend-design, frontend-a11y, security-review and article-writing). OpenCode discovered all four and connected to Playwright. Firefox opened a blank page. No restart was required.

Use Vite with React, plain JavaScript and client-side routes. (December 2026: routes moved from the hash to normal paths so search engines can index each discussion; see `scripts/prerender.mjs`.) Keep the forum directory central: a panoramic lagoon above the boards, navigation to the left and community activity to the right. Use Segoe UI and the specified fallbacks, navy text on aqua glass and pale text on indigo at sunset. On narrow screens prioritize the discussion over sidebars.

Match both the Supabase project name and its URL using the authenticated CLI before migrations, seeding or tests. The supplied keys use Supabase's publishable and secret formats. Only the publishable key and project URL belong in Vite. Keep releases manual until the owner authorizes publication.

Email confirmation is enabled. The registration test uses an Amazon SES mailbox simulator address because Supabase rejects example.com for signup. Other tests create confirmed users through the test admin API. Username login is exercised by invoking the actual Edge handler locally against test Auth; publishing that handler requires deployment approval. A three-minute presence window includes only visible, active sessions. The rank function is defined with accounts and connected to post counts in stage 3.
