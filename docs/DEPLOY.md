# Deploy

1. Ask the owner before creating the public repository `aerolagoon`.
2. Push migrations to the live Supabase project. Do not run the seed there.
3. In repository settings add Actions variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
4. Add `.github/workflows/deploy.yml`: checkout, `npm ci`, `npm run build`, upload `dist`, deploy to Pages.
5. Set Pages source to GitHub Actions.
6. In Supabase Auth set the site URL and redirect URL to the Pages address.
7. Open the live URL and repeat the smoke test with two accounts.
