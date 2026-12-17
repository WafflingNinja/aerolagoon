-- Word filter, flood filter and a lockdown switch, after the raid of 17 December 2026.
--
-- The raid showed three more gaps next to the newcomer limits in 20261218000200:
--   1. A username with a racial slur in it registered (it wrote l instead of i).
--   2. Slurs and walls of repeated emoji went straight into the shoutbox.
--   3. Moderators had no way to stop new accounts posting while they cleaned up.
--
-- Usernames: a name is refused if, after turning look-alike characters into letters (0 o, 1 i,
-- 3 e, 4 a, 5 s, 7 t, 8 b, @ a, $ s, ! i, | i, l i) and dropping everything else, it contains a word from
-- internal.blocked_words.
-- Content: accounts younger than 7 days cannot post slurs (checked word by word, so spaces still
-- separate words) or a long run of the same few characters repeated. Older accounts are not checked.
-- Lockdown: while internal.flags 'lockdown' is on, accounts younger than 24 hours cannot post at
-- all. Turn it on and off in the Supabase SQL editor:
--   update internal.flags set on_ = true  where name = 'lockdown';
--   update internal.flags set on_ = false where name = 'lockdown';
-- Edit the word list the same way, for example:
--   insert into internal.blocked_words values ('someword', 'slur');   -- names and posts
--   insert into internal.blocked_words values ('someword', 'name');   -- usernames only
--   delete from internal.blocked_words where word = 'someword';

create table internal.blocked_words(
 word text primary key check(word ~ '^[a-z0-9]+$'),
 kind text not null check(kind in ('slur','name'))
);
alter table internal.blocked_words enable row level security;
-- Words are written in plain lower case. Both the word and the text are simplified the same way
-- when they are compared, so "hitler" also catches "H1tl3r".
insert into internal.blocked_words values
 ('nigg','slur'),('faggot','slur'),('fagot','slur'),('tranny','slur'),
 ('hitler','name'),('retard','name'),('chink','name'),('pulamea','name');

create table internal.flags(name text primary key,on_ boolean not null default false);
alter table internal.flags enable row level security;
insert into internal.flags values('lockdown',false);

create function internal.plain(t text,spaced boolean default false) returns text immutable language sql set search_path='' as $$
 select regexp_replace(translate(lower(coalesce(t,'')),'0134578@$!|l','oieastbasiii'),'[^a-z0-9]',case when spaced then ' ' else '' end,'g')
$$;

-- Does the text contain a blocked word? Names ignore spaces; posts keep words apart.
create function internal.blocked(t text,in_post boolean default false) returns boolean stable language sql security definer set search_path='' as $$
 select exists(
  select from internal.blocked_words w
  where (not in_post or w.kind='slur')
   and internal.plain(t,in_post) like '%'||internal.plain(w.word)||'%')
$$;
revoke all on function internal.blocked(text,boolean) from public;

create or replace function internal.signup() returns trigger language plpgsql security definer set search_path='' as $$
declare name text=trim(new.raw_user_meta_data->>'username');
begin
 if coalesce(new.raw_app_meta_data->>'provider','')<>'system' then
  if lower(name) ~ '(aerolagoon|lagoon_?team|bot_?[0-9]*$)' then
   raise exception 'That username is reserved.' using errcode='23514';
  end if;
  if internal.blocked(name) then
   raise exception 'That username is not allowed.' using errcode='23514';
  end if;
 end if;
 insert into public.profiles(id,username) values(new.id,name);
 insert into public.user_settings(user_id) values(new.id);
 return new;
end $$;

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
 if internal.blocked(txt,true) then raise exception 'That contains a word that is not allowed here.'; end if;
 -- A chunk of up to 12 characters repeated 8 or more times in a row, in a long text.
 if length(txt)>=40 and txt ~ '(.{1,12}?)\1{7,}' then
  raise exception 'That looks like a flood of repeated characters. Please write something shorter.';
 end if;
 return new;
end $$;
