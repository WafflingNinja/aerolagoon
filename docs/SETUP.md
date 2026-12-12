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
