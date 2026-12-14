-- Checks for 20261216000100_hardening.sql on a throwaway local Postgres.
-- Apply tests/sql/local-prelude.sql and every migration first (see docs/TESTING.md), then run
-- this file with psql and compare each ERROR with the comment on its line.
\set ON_ERROR_STOP 0
select count(*) as insert_policies from pg_policies where tablename='posts' and cmd='INSERT';  -- 0
insert into auth.users(id,email,raw_user_meta_data,email_confirmed_at) values
 ('33333333-3333-4333-8333-333333333333','c@x.test','{"username":"Carol"}',now()),
 ('44444444-4444-4444-8444-444444444444','d@x.test','{"username":"Danny"}',now());
set role authenticated; set request.jwt.claim.sub='33333333-3333-4333-8333-333333333333';
-- Zero-width space, word joiner, BOM, bidi override, Braille blank, Hangul filler, tag character
select public.new_thread(1, E'​​​', '', 'body');  -- blank title: error
select public.new_thread(1, 'Real title', '', E'⁠﻿ ‮⠀ㅤ\U000E0041');  -- blank body: error
select public.new_thread(1, 'Real title', '', E'hello​there') as tid \gset
select public.reply(:tid, E'‌‍');  -- blank reply: error
select public.reply(:tid, 'a real reply') as pid \gset
select public.change_post(:pid, E' ­');  -- blank edit: error
select public.shout(E'​');  -- blank shout: error
select public.shout('hi all');
select public.send_message('44444444-4444-4444-8444-444444444444', E'﻿');  -- blank message: error
select public.send_message('44444444-4444-4444-8444-444444444444', 'hello Danny') is not null as sent;
select public.report('thread', :'tid', E'​');  -- blank report: error
select internal.has_text('x');  -- no access to internal: error
reset role;
select internal.has_text(E'​'), internal.has_text(E'​a'), internal.has_text('🐬');  -- f t t
select (select count(*) from public.posts) as posts, (select count(*) from public.shouts where body='hi all') as shouts;  -- posts include the bots' starter threads
