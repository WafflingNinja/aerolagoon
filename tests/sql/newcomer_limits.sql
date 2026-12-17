-- Checks for 20261218000200_newcomer_limits.sql on a throwaway local Postgres.
-- Apply tests/sql/local-prelude.sql and every migration first (see docs/TESTING.md), then run
-- this file with psql and compare each result or ERROR with the comment on its line.
\set ON_ERROR_STOP 0
insert into auth.users(id,email,raw_user_meta_data,email_confirmed_at) values
 ('66666666-6666-4666-8666-666666666601','n1@x.test','{"username":"Newbie"}',now()),
 ('66666666-6666-4666-8666-666666666602','n2@x.test','{"username":"Moderator2"}',now());
update public.profiles set role='moderator' where username='Moderator2';

-- 1. A brand-new account can read but not post.
set role authenticated;
select set_config('request.jwt.claim.sub','66666666-6666-4666-8666-666666666601',false);
select public.shout('hello');  -- ERROR: New accounts can read for 30 minutes before they post.
select public.new_thread(1,'First thread','About things','Body text');  -- ERROR: New accounts can read for 30 minutes
select public.send_message('66666666-6666-4666-8666-666666666602','hi');  -- ERROR: New accounts can read for 30 minutes
reset role;
select count(*) as shouts_so_far from public.shouts;  -- 0

-- 2. After 30 minutes it can post, a little at a time and never the same text twice.
update public.profiles set created_at=now()-interval '1 hour' where username='Newbie';
set role authenticated;
select public.shout('hello');  -- (void, no error)
select public.shout('hello');  -- ERROR: You already posted that.
select public.shout('  HELLO ');  -- ERROR: You already posted that. (case and spaces ignored)
select public.shout('second');  -- (void, no error)
select public.shout('third');  -- (void, no error)
select public.shout('fourth');  -- ERROR: New accounts can only post a little at a time.
select public.new_thread(1,'First thread','About things','Body text') > 0 as thread_ok;  -- t
select public.new_thread(1,'Second thread','About things','Other text') > 0 as second_thread_ok;  -- t
select public.new_thread(1,'Third thread','About things','More text');  -- ERROR: New accounts can only post a little at a time.
reset role;
select count(*) as shouts from public.shouts;  -- 3
select count(*) as threads from public.threads where author='66666666-6666-4666-8666-666666666601';  -- 2

-- 3. After a day the per-minute allowance is the normal one, but repeats are still refused.
delete from internal.limits where user_id='66666666-6666-4666-8666-666666666601';
update public.profiles set created_at=now()-interval '2 days' where username='Newbie';
set role authenticated;
select count(*) from (select public.shout('day two ' || g) from generate_series(1,6) g) s;  -- 6
select public.shout('day two 1');  -- ERROR: You already posted that.
reset role;

-- 4. After a week there is no extra limit at all.
delete from internal.limits where user_id='66666666-6666-4666-8666-666666666601';
update public.profiles set created_at=now()-interval '8 days' where username='Newbie';
set role authenticated;
select public.shout('veteran');  -- (void, no error)
select public.shout('veteran');  -- (void, no error)
reset role;

-- 5. Moderators are never limited, even on a new account.
set role authenticated;
select set_config('request.jwt.claim.sub','66666666-6666-4666-8666-666666666602',false);
select public.shout('mod says hello');  -- (void, no error)
select public.shout('mod says hello');  -- (void, no error)
reset role;

-- 6. Database jobs (auth.uid() is null: bots, cron, migrations) are not limited.
select set_config('request.jwt.claim.sub','',false);
insert into public.shouts(author,body) values('66666666-6666-4666-8666-666666666602','from a job'),('66666666-6666-4666-8666-666666666602','from a job');  -- INSERT 0 2
