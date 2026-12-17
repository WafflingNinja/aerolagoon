-- Limits for brand-new accounts, after the raid of 17 December 2026.
--
-- A script registered a few accounts and one of them wrote 194 threads and 545 shouts in about an
-- hour, because every new member had the same limits as a long-standing one. New members now
-- start with three limits, none of which touches members who have been around for a while:
--   1. For the first 30 minutes an account can read but not post, shout or send messages.
--   2. For the first 24 hours the per-minute allowance is much smaller.
--   3. For the first 7 days the same text cannot be posted twice within 10 minutes.
-- Only the role "member" is limited. Moderators, admins, the house account and bots are not, and
-- neither are database jobs (auth.uid() is null there), so the bots and migrations keep working.

create function internal.newcomer_guard() returns trigger language plpgsql security definer set search_path='' as $$
declare
 uid uuid=auth.uid();
 who text;
 joined timestamptz;
 n int;
 cap int;
 repeated boolean=false;
begin
 if uid is null then return new; end if;
 select role,created_at into who,joined from public.profiles where id=uid;
 if who is distinct from 'member' or joined is null or joined<now()-interval '7 days' then return new; end if;

 if joined>now()-interval '30 minutes' then
  raise exception 'New accounts can read for 30 minutes before they post. Please come back soon.' using errcode='42501';
 end if;

 if joined>now()-interval '24 hours' then
  cap=case tg_table_name when 'threads' then 2 when 'posts' then 6 when 'shouts' then 3 else 3 end;
  insert into internal.limits as l(user_id,kind) values(uid,tg_table_name||'_new')
  on conflict(user_id,kind) do update set
   hits=case when l.started<now()-interval '1 minute' then 1 else l.hits+1 end,
   started=case when l.started<now()-interval '1 minute' then now() else l.started end
  returning l.hits into n;
  if n>cap then raise exception 'New accounts can only post a little at a time. Wait a minute and try again.'; end if;
 end if;

 if tg_table_name='threads' then
  repeated=exists(select from public.threads where author=uid and lower(trim(title))=lower(trim(new.title)) and created_at>now()-interval '10 minutes');
 elsif tg_table_name='posts' then
  repeated=exists(select from public.posts where author=uid and lower(trim(body))=lower(trim(new.body)) and created_at>now()-interval '10 minutes');
 elsif tg_table_name='shouts' then
  repeated=exists(select from public.shouts where author=uid and lower(trim(body))=lower(trim(new.body)) and created_at>now()-interval '10 minutes');
 else
  repeated=exists(select from public.messages where sender=uid and lower(trim(body))=lower(trim(new.body)) and created_at>now()-interval '10 minutes');
 end if;
 if repeated then raise exception 'You already posted that. Please do not repeat yourself.'; end if;
 return new;
end $$;

create trigger newcomer_threads before insert on public.threads for each row execute function internal.newcomer_guard();
create trigger newcomer_posts before insert on public.posts for each row execute function internal.newcomer_guard();
create trigger newcomer_shouts before insert on public.shouts for each row execute function internal.newcomer_guard();
create trigger newcomer_messages before insert on public.messages for each row execute function internal.newcomer_guard();
