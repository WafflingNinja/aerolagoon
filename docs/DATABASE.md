# Database

Tables: profiles (1:1 with auth.users), categories, boards, threads, posts, reactions, bookmarks, follows, thread_reads, thread_views, notifications, conversations, conversation_members, messages, shouts, reports, bans, user_settings, moderation_logs, site_settings.

Roles: `member`, `moderator`, `admin`, plus `staff` (the house account) and `bot` (automated accounts). Bot state lives in `internal.bots`, `internal.bot_prompts` and `internal.bot_welcomed`.

Supabase Auth replaces the `users` and `sessions` tables. Emails stay in `auth.users`.

## Rules
- RLS enabled on every table in the same migration that creates it.
- Unique: lower(username); reactions(post_id, user_id); bookmarks and follows (user_id, thread_id).
- Soft delete (`deleted_at`) for threads and posts.
- Deleting an account keeps content, shown as "Deleted member".
- Counts and ranks are computed server-side (views or triggers), never sent by the client.
- Notifications are created by triggers and never for your own action.
- Index every foreign key, plus threads(board_id, pinned, last_post_at) and posts(thread_id, created_at).
- Full-text search: generated `tsvector` columns with GIN indexes, queried through an RPC.
- Appear Offline: expose presence through a view that hides it from other members.
- Automatic API grants are off on these projects: every migration must `grant` the needed privileges to `anon` and `authenticated` explicitly (least privilege), along with RLS policies.
