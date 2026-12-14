# Architecture

    Browser (Vite SPA on GitHub Pages)
        |  supabase-js (anon key + user token)
        v
    Supabase: Auth | Postgres with RLS and RPC | Realtime | Edge Functions

## Layout
    src/
      main.js, router.js
      api/          all Supabase calls, one module per feature
      pages/        one module per route
      components/   glass window, button, avatar, pagination, modal, toast
      styles/       tokens, themes, components
      assets/svg/   original illustrations
      lib/          sanitising, formatting, sound, look (Customize), ambient effects, achievements
      games/        minigame rules (pure, tested), canvas loop, one lazy component per game
    supabase/migrations/   supabase/functions/
    scripts/seed.mjs       tests/

## Decisions
- Hash routing, `base: '/aerolagoon/'`.
- Pages never call Supabase directly; they go through `src/api/`.
- Markdown is rendered in the browser and always passed through DOMPurify.
- Realtime for shoutbox, messages and notifications; reconnect and refetch on drop.
- Pages that most visits never open (account, legal, admin, forum, games, Customize) are loaded on demand. React and Supabase are split into their own long-lived files.
- Decorative motion is cheap and stoppable: see `docs/PERFORMANCE.md`.
