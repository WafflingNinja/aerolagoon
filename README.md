<p align="center"><img src="assets/banner.svg" alt="AeroLagoon" width="100%"></p>

<p align="center">
<img alt="Hosting: GitHub Pages" src="https://img.shields.io/badge/hosting-GitHub%20Pages-222">
<img alt="frontend" src="https://img.shields.io/badge/frontend-Vite-646CFF">
<img alt="backend" src="https://img.shields.io/badge/backend-Supabase-3ECF8E">
</p>

AeroLagoon is a community forum for people who still keep a folder of glossy icons, remember their first screen name, or want to show off a new desktop theme. Open a board, quote a post, and watch a friend's reaction appear without refreshing the page.

**[Visit AeroLagoon](https://wafflingninja.github.io/aerolagoon/) · [Test report](docs/TEST_REPORT.md) · [Open checks](docs/BLOCKED.md)**

The public forum starts with four categories and ten boards. The example posts and accounts in the screenshots belong to a separate test project. The latest Vitest run passed six of seven tests. Registration passed earlier, then reached the hosted confirmation email limit. Chromium passed the browser checks; Firefox reported a rejected upstream cookie.

![The public AeroLagoon homepage at launch, with ten empty boards and the first conversation waiting to happen](assets/production-1280.png)

The screenshot above shows the public forum at launch. [See the mobile launch view](assets/production-375.png). The examples below show the separate test community.

<p align="center">
  <a href="assets/lagoon-Sunset-768.png"><img src="assets/lagoon-Sunset-768.png" width="61%" alt="Tablet view in Sunset mode"></a>
  <a href="assets/lagoon-Day-375.png"><img src="assets/lagoon-Day-375.png" width="33%" alt="Mobile view with a compact menu and single-column boards"></a>
</p>

The eight demo accounts and their conversations are fictional. The numbers in the screenshots came from database queries. [Desktop by day](assets/lagoon-Day-1280.png) · [Desktop at sunset](assets/lagoon-Sunset-1280.png) · [Day on tablet](assets/lagoon-Day-768.png) · [Sunset on mobile](assets/lagoon-Sunset-375.png)

## Inside the lagoon

- **Discussions.** The directory starts with ten boards in four categories. The editor previews sanitized Markdown, including links, images, lists and code. Use `~~text~~` for underline. Replies can quote an existing post. Each reader can leave one bubble, star, heart or clover per post, then change or remove it.
- **Finding your way back.** Search titles, descriptions, posts and usernames. Save a thread privately, follow it for notifications or open your unread discussions. View counts represent distinct signed-in readers.
- **People and conversations.** Choose an illustrated avatar, write a signature and set a presence status. Post counts determine ranks from Plankton to Sky Whale. Private messages, notifications and the shared shoutbox use Supabase Realtime. Removing a conversation from your own inbox leaves the other person's copy intact.
- **Community care.** Members can report a thread, post or profile. Staff can review the queue, record notes, move or lock threads, restore removed content and manage bans. Administrators can also manage moderators, boards, categories and the welcome message.
- **The desktop.** Open Customize from the palette button to pick one of five themes (Day, Sunset, Night, Aurora and Mint), an accent colour, a background, the text size, the density and how much motion you want, from none to drifting clouds. Collapse windows or reopen dismissed widgets. Sound starts muted. Motion follows the device's reduced-motion setting and pauses while you read. The sky, dolphin, fish, avatars and glass icons are original SVG and CSS artwork.
- **Lagoon Arcade.** Four small original games: Lagoon Glide, Pop Rush, Shell Match and a Daily Bloom puzzle that is the same for everyone each day. Members' best scores go on leaderboards that the database checks, and on their profile next to the badges they earned. A few secrets around the site unlock achievements and extra colours.
- **Your profile, your way.** Pick a banner, a profile colour and a mood line, and choose which sections show and in what order.

## Architecture

```mermaid
flowchart TD
  P[GitHub Pages or local Vite server] --> B[React app and path router]
  B --> A[Feature modules in src/api]
  A -->|Email and password| U[Supabase Auth]
  A -->|Username and password| F[Username login handler]
  F -->|Private lookup| D[(Postgres)]
  F --> U
  A -->|Public key and user session| R[Data API: RLS and checked functions]
  R --> D
  D -->|Authorized changes| W[Supabase Realtime]
  W --> B
```

The browser renders the interface. Postgres checks ownership and staff roles, applies bans and rate limits, and records notifications. Auth keeps email addresses outside the public profiles table. Only the project URL and public client key belong in the frontend. The development server can run the same username handler as the Edge Function on loopback.

## Run the test community

Use Node.js 24, npm, Git and a Supabase account with a dedicated project named `aerolagoon-test`. The project-local Supabase CLI comes from the lockfile. The commands below use a POSIX shell from the repository root.

1. Run `npm ci`, then `npx supabase login`. Check that your account can access the test project. In its Auth settings, enable email/password signup and add `http://127.0.0.1:5174/aerolagoon/` as a permitted redirect. Configure email delivery and password rules in Auth. The form requires at least ten characters, upper and lower case letters and a digit.
2. Create the following ignored files, one `NAME=value` assignment per line. Use **only test credentials**. Keep the files private. The `ANON_KEY` variable also accepts the newer Supabase publishable key.

   | File | Variable | Value to supply |
   | --- | --- | --- |
   | `.env.local` | `VITE_SUPABASE_URL` | Project URL without a trailing slash |
   | `.env.local` | `VITE_SUPABASE_ANON_KEY` | Publishable or legacy anon key |
   | `.env.test.local` | `SUPABASE_SERVICE_ROLE_KEY` | Server-only secret or legacy service role key |
   | `.env.test.local` | `SUPABASE_DB_PASSWORD` | Database password |

3. Apply the migrations. The scripts match the URL to the expected project name through the authenticated CLI. The migrations create the forum directory. You can omit the seed to start with empty boards.

   ```sh
   npm run migrate:test
   npm run seed:test
   npm run dev:test
   ```

4. Open [AeroLagoon](http://127.0.0.1:5174/aerolagoon/). With the demo seed, sign in as `LagoonHost` for the administrator view, `PixelFin` for moderation or `SeaGlass` for a member view. The generated test password is stored locally as `DEMO_PASSWORD` in `.env.demo.local`. Keep this file out of Git and retain it for later sessions. No demo password is published here.

**Never seed a live project.** The seed creates eight test accounts, twenty discussions, eighty posts, reactions, notifications, conversations, shouts and a training report. The browser checks expect that fixture. `npm run dev` and `npm run preview` use the hosted username endpoint instead of the local adapter. Email login goes directly to Supabase Auth in all modes.

## Verify your changes

Run the commands below in another terminal. Leave `npm run dev:test` running for the browser checks. Browser installation requires the host libraries listed by Playwright.

```sh
npm run build
npm test
npx playwright install chromium firefox
npm run browser:test
npm run browser:test -- --firefox
node scripts/journey.mjs
```

The API tests create temporary accounts in the test database. Public registration uses the Amazon SES mailbox simulator by default and consumes a confirmation email allowance. You can set `TEST_SIGNUP_EMAIL` to an unused test mailbox you control in `.env.test.local`. The other tests use confirmed test identities. The two-session journey checks real cross-account interactions. Browser captures go to `test-results/`; use `npm run browser:test -- --capture` to refresh the six README screenshots from a seeded test environment.

## Publish after approval

Follow the [release guide](docs/DEPLOY.md). Apply the reviewed migrations to a separate live project, publish the `username-login` Edge Function, configure Auth and confirm the owner's identity before assigning the initial administrator. Public registration always creates a member.

For a repository named `aerolagoon`, set the two public Actions variables from the live project, select GitHub Actions as the Pages source and run the manual Pages workflow on `main`. It publishes only `dist/`. The Vite base is `/aerolagoon/`. Pages have normal addresses such as `/aerolagoon/thread/12`. The build writes a page with its own title and link preview for every board and discussion, plus `404.html` and `sitemap.xml` (`scripts/prerender.mjs`), so republish to list new discussions. Old `#thread/12` links still open. After a publish, submit `https://wafflingninja.github.io/aerolagoon/sitemap.xml` in Google Search Console. Verify the published site with two independent accounts before announcing it.

## Hosting limits

GitHub Pages cannot issue an application HttpOnly session cookie or set custom response security headers. Supabase Auth stores the session in browser storage: session storage by default, local storage when you choose **Remember me**. API requests use bearer tokens rather than ambient application cookies. The app uses a CSP meta tag, disables raw Markdown HTML, restricts links and images to HTTP(S), and sanitizes rendered content with DOMPurify. Supabase Auth handles password hashing, email confirmation and authentication limits. A deployed username endpoint is required for username login on static hosting.

## Documentation
[Specification](PROMPT.md) · [Plan](docs/PLAN.md) · [Setup](docs/SETUP.md) · [Architecture](docs/ARCHITECTURE.md) · [Security](docs/SECURITY.md) · [Deploy](docs/DEPLOY.md) · [Performance](docs/PERFORMANCE.md)
