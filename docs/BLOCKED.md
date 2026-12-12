# Open checks

## Stage 2: Confirmation email quota

The public registration test passed in the stage run. The full-suite rerun returned `over_email_send_rate_limit` from Supabase Auth. Rerun `npm test` once the test project's email quota resets. Leave email confirmation and rate limits enabled.

## Stage 6: Firefox console

Firefox rejects the Cloudflare `__cf_bm` cookie on the hosted Supabase Realtime WebSocket response. It happened on initial inspection and in the full Firefox run. The application does not set that header. Both theme and viewport matrices finished, but the Firefox console assertion failed. Retest with `npm run browser:test -- --firefox` after the upstream cookie issue is resolved. Do not suppress console errors.

## Stage 7: Live member verification

Publication was approved without demo accounts. Two real, confirmed member accounts are needed for the live member smoke test. The owner must register and confirm their account before the first administrator can be assigned. Keep the live project free of test accounts and seed data.
