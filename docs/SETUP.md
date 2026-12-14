# What the owner has to do

1. Create a free Supabase account and two projects: `aerolagoon` (live) and `aerolagoon-test`.
2. From each project's API settings copy the Project URL and anon key.
3. Put the test values in `.env.local` (ignored by git):

       VITE_SUPABASE_URL=...
       VITE_SUPABASE_ANON_KEY=...

4. Keep the test `service_role` key in `.env.test.local` for seeding and tests only. Never paste it into chat or commit it.
5. Install and log in to the Supabase CLI yourself (`npx supabase login`) so migrations can be pushed.
6. After registering on the live site, make yourself administrator in the Supabase SQL editor:

       update public.profiles set role = 'admin' where username = 'YOUR_NAME';

## Before you publish: legal pages and Supabase email links

The site has a Privacy Policy, Terms of Service, Community Rules, Cookies page and Copyright notice (`src/pages/Legal.jsx`). They are written for how this app really works, but they are a starting point, not legal advice. Have a lawyer review them for your country before launch. Specifically:

1. Set two public repository variables (GitHub: Settings, Secrets and variables, Actions, Variables):
   - `VITE_OPERATOR_NAME`: your name or the organization that runs the site (shown as the data controller).
   - `VITE_CONTACT_EMAIL`: an address for privacy, takedown and legal requests. Without it the pages only offer a private message to an administrator, which people without an account cannot use.
   For local builds put the same two names in `.env.local`.
2. If you serve people in the US, register a DMCA designated agent with the US Copyright Office to get the safe harbor the copyright page describes.
3. When you change the policies in a way members must accept, update `LEGAL_VERSION` and `LEGAL_DATE` in `src/legal/operator.js`.
4. In Supabase, Authentication, URL Configuration: set the Site URL to the live site and add `https://wafflingninja.github.io/aerolagoon/` (and any local dev URL) to Redirect URLs. Confirmation and password reset links return there. Without this, those links fail.
5. Account deletion is handled by request through the contact address. A self-service delete button is not built yet.

## Email confirmation (recommended)

The live project accepts sign-ups without confirming the email address (Authentication, Sign In / Providers, Email, "Confirm email" is off). Anyone can register with an address they do not own. To turn it on:

1. Set up custom SMTP first (Authentication, Emails, SMTP Settings) with a mail provider. The built-in sender allows only 2 emails an hour, which is why registration hit the email quota before.
2. Turn on "Confirm email". The site already tells new members to open the confirmation email when sign-up returns no session.

## CAPTCHA (Cloudflare Turnstile, optional)

1. In the Cloudflare dashboard, open Turnstile and add a widget for `wafflingninja.github.io` (Managed mode). It gives a site key and a secret key.
2. In GitHub, Settings, Secrets and variables, Actions, Variables: add `VITE_TURNSTILE_SITE_KEY` with the site key. The site key is public by design. Rebuild the site.
3. Only after that build is live: in Supabase, Authentication, Attack Protection, turn on CAPTCHA protection, choose Turnstile and paste the secret key. Turning it on earlier blocks every sign-up and log-in, because the old site sends no token.
4. Redeploy the `username-login` Edge Function from this repository, so username log-ins pass the token on.

## Donations (optional)

1. Make a page on a donation platform, such as Ko-fi, Buy Me a Coffee, Liberapay, PayPal.me or GitHub Sponsors.
2. In GitHub, Settings, Secrets and variables, Actions, Variables: add `VITE_DONATE_URL` with that page's full `https://` address. For local builds put it in `.env.local`. Rebuild the site.

3. For Bitcoin, add `VITE_BITCOIN_ADDRESS` with a mainnet receiving address (`bc1...`, `1...` or `3...`). It works alone or next to `VITE_DONATE_URL`. The site shows it with Copy and Open in wallet buttons. The site checks only the format, not the checksum, so paste it straight from your wallet and send yourself a small test amount from another wallet before you rely on it. Use a wallet you made for donations only: every payment to the address, and its balance, is public on the blockchain, and the address is printed in the public page source.

The site then shows a "Support AeroLagoon" link in the footer, a closable "Support the lagoon" panel at the bottom of the right sidebar, and a donation paragraph in the Privacy Policy and Terms naming the platform. Without either variable, or with values that fail the format check, none of these appear. Payment happens on the platform; the site never handles card or bank details. Donations in some countries count as taxable income: check your local rules.
