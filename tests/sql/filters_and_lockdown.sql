-- Checks for 20261218000300_filters_and_lockdown.sql on a throwaway local Postgres.
-- Apply tests/sql/local-prelude.sql and every migration first (see docs/TESTING.md), then run
-- this file with psql and compare each result or ERROR with the comment on its line.
\set ON_ERROR_STOP 0

-- 1. The word check on its own.
select internal.blocked('NlGGA');  -- t
select internal.blocked('N1gg3r_fan');  -- t
select internal.blocked('x_Hitler_99');  -- t
select internal.blocked('pulamea');  -- t
select internal.blocked('Higgins');  -- f
select internal.blocked('Scunthorpe');  -- f
select internal.blocked('Ann Iggy was here', true);  -- f (spaces keep words apart in posts)
select internal.blocked('some n1gg4 text', true);  -- t
select internal.blocked('hitler was a dictator', true);  -- f (name-only words are not checked in posts)

-- 2. Sign-up refuses blocked names and still accepts ordinary ones and system accounts.
insert into auth.users(id,email,raw_user_meta_data,email_confirmed_at) values
 ('77777777-7777-4777-8777-777777777701','a@x.test','{"username":"NlGGA"}',now());  -- ERROR: That username is not allowed.
insert into auth.users(id,email,raw_user_meta_data,email_confirmed_at) values
 ('77777777-7777-4777-8777-777777777702','b@x.test','{"username":"Higgins"}',now());  -- INSERT 0 1
select count(*) as blocked_name_accounts from public.profiles where username='NlGGA';  -- 0

-- 3. Members of different ages and a new moderator.
insert into auth.users(id,email,raw_user_meta_data,email_confirmed_at) values
 ('77777777-7777-4777-8777-777777777703','two-days@x.test','{"username":"TwoDays"}',now()),
 ('77777777-7777-4777-8777-777777777704','two-hours@x.test','{"username":"TwoHours"}',now()),
 ('77777777-7777-4777-8777-777777777705','veteran@x.test','{"username":"Veteran"}',now()),
 ('77777777-7777-4777-8777-777777777706','mod@x.test','{"username":"NewMod"}',now());
update public.profiles set created_at=now()-interval '2 days' where username='TwoDays';
update public.profiles set created_at=now()-interval '2 hours' where username='TwoHours';
update public.profiles set created_at=now()-interval '8 days' where username='Veteran';
update public.profiles set role='moderator' where username='NewMod';

-- 4. Content filters apply to accounts younger than 7 days.
set role authenticated;
select set_config('request.jwt.claim.sub','77777777-7777-4777-8777-777777777703',false);
select public.shout('you are a n1gga');  -- ERROR: That contains a word that is not allowed here.
select public.shout('Ann Iggy was here');  -- (void, no error)
select public.shout(repeat('🇮🇱',30));  -- ERROR: That looks like a flood of repeated characters.
select public.shout('hahahahahahahahahahahahahahahahahahahahahahahahahahaha');  -- ERROR: That looks like a flood of repeated characters.
select public.shout('A perfectly normal and rather long sentence about the glossy Windows Vista era and MSN Messenger, with nothing repeated.');  -- (void, no error)
select public.new_thread(1,'A f4ggot thread','About things','Body');  -- ERROR: That contains a word that is not allowed here.
reset role;

-- 5. Accounts older than a week are not checked.
set role authenticated;
select set_config('request.jwt.claim.sub','77777777-7777-4777-8777-777777777705',false);
select public.shout('veteran says n1gga');  -- (void, no error)
reset role;

-- 6. Lockdown stops accounts younger than 24 hours, and nobody else.
update internal.flags set on_=true where name='lockdown';
delete from internal.limits;
set role authenticated;
select set_config('request.jwt.claim.sub','77777777-7777-4777-8777-777777777704',false);
select public.shout('locked out');  -- ERROR: New accounts cannot post right now while the moderators deal with a problem.
select set_config('request.jwt.claim.sub','77777777-7777-4777-8777-777777777703',false);
select public.shout('two days old is fine');  -- (void, no error)
select set_config('request.jwt.claim.sub','77777777-7777-4777-8777-777777777706',false);
select public.shout('moderators are never limited');  -- (void, no error)
reset role;
update internal.flags set on_=false where name='lockdown';
set role authenticated;
select set_config('request.jwt.claim.sub','77777777-7777-4777-8777-777777777704',false);
select public.shout('back again');  -- (void, no error)
reset role;

-- 7. Database jobs are never checked.
select set_config('request.jwt.claim.sub','',false);
insert into public.shouts(author,body) values('77777777-7777-4777-8777-777777777706','n1gga from a job');  -- INSERT 0 1
