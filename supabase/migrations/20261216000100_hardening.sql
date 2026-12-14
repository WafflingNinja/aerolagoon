-- Hardening from an outside review.
--
-- 1. public.posts had an INSERT policy, but members have no INSERT privilege on the table: replies
--    go through public.reply(), which checks locks and deletion and updates last_post_at. The
--    policy did nothing, and a future GRANT INSERT would have let posts skip those checks. Drop it.
drop policy if exists unlocked on public.posts;

-- 2. trim() only removes ordinary spaces, so a post made of zero-width or other invisible
--    characters counted as text and showed up blank. internal.has_text() is true only when
--    something visible remains after removing white space, control and format characters,
--    invisible fillers (Hangul fillers, Braille blank) and Unicode tag characters.
create function internal.has_text(t text) returns boolean immutable language sql set search_path='' as $$
 select regexp_replace(coalesce(t,''),
  '[[:space:][:cntrl:] ­͏؜ᅟᅠ឴឵᠋-᠏ -‏ -  -⁯⠀　ㅤ︀-️﻿ﾠ\U000E0000-\U000E007F]',
  '','g')<>''
$$;
revoke all on function internal.has_text(text) from public,anon,authenticated;

-- NOT VALID: existing rows are not rechecked, so the migration cannot fail on old content.
-- Every new row and every edit is checked.
alter table public.threads add constraint threads_title_visible check(internal.has_text(title)) not valid;
alter table public.posts add constraint posts_body_visible check(internal.has_text(body)) not valid;
alter table public.messages add constraint messages_body_visible check(internal.has_text(body)) not valid;
alter table public.shouts add constraint shouts_body_visible check(internal.has_text(body)) not valid;
alter table public.reports add constraint reports_reason_visible check(internal.has_text(reason)) not valid;
