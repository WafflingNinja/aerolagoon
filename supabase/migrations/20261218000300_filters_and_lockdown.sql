-- Flood filter and a lockdown switch, after the raid of 17 December 2026.
--
-- The raid showed two gaps next to the newcomer limits in 20261218000200:
--   1. Walls of repeated emoji or characters went straight into the shoutbox.
--   2. Moderators had no way to stop new accounts posting while they cleaned up.
--
-- Word filtering of usernames and posts is NOT done here: the automatic moderation that runs in
-- the databases (internal.automod_*) already does it.
--
-- Flood filter: accounts younger than 7 days cannot post a long text with a chunk of up to 12
-- characters repeated 8 or more times in a row.
-- Lockdown: while internal.flags 'lockdown' is on, accounts younger than 24 hours cannot post at
-- all. Turn it on and off in the Supabase SQL editor:
--   update internal.flags set on_ = true  where name = 'lockdown';
--   update internal.flags set on_ = false where name = 'lockdown';

create table internal.flags(name text primary key,on_ boolean not null default false);
alter table internal.flags enable row level security;
insert into internal.flags values('lockdown',false);

create or replace function internal.newcomer_guard() returns trigger language plpgsql security definer set search_path='' as $$
declare
 uid uuid=auth.uid();
 who text;
 joined timestamptz;
 n int;
 cap int;
 txt text;
 repeated boolean=false;
begin
 if uid is null then return new; end if;
 select role,created_at into who,joined from public.profiles where id=uid;
 if who is distinct from 'member' or joined is null or joined<now()-interval '7 days' then return new; end if;

 if joined>now()-interval '24 hours' and coalesce((select on_ from internal.flags where name='lockdown'),false) then
  raise exception 'New accounts cannot post right now while the moderators deal with a problem. Please try again later.' using errcode='42501';
 end if;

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
  txt=new.title||' '||new.description;
  repeated=exists(select from public.threads where author=uid and lower(trim(title))=lower(trim(new.title)) and created_at>now()-interval '10 minutes');
 elsif tg_table_name='posts' then
  txt=new.body;
  repeated=exists(select from public.posts where author=uid and lower(trim(body))=lower(trim(new.body)) and created_at>now()-interval '10 minutes');
 elsif tg_table_name='shouts' then
  txt=new.body;
  repeated=exists(select from public.shouts where author=uid and lower(trim(body))=lower(trim(new.body)) and created_at>now()-interval '10 minutes');
 else
  txt=new.body;
  repeated=exists(select from public.messages where sender=uid and lower(trim(body))=lower(trim(new.body)) and created_at>now()-interval '10 minutes');
 end if;
 if repeated then raise exception 'You already posted that. Please do not repeat yourself.'; end if;
 -- A chunk of up to 12 characters repeated 8 or more times in a row, in a long text.
 if length(txt)>=40 and txt ~ '(.{1,12}?)\1{7,}' then
  raise exception 'That looks like a flood of repeated characters. Please write something shorter.';
 end if;
 return new;
end $$;
