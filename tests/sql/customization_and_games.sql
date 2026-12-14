-- Checks for 20261215000100_customization_and_games.sql on a throwaway local Postgres.
-- Apply tests/sql/local-prelude.sql and every migration first (see docs/TESTING.md), then run
-- this file with psql and compare each ERROR with the comment on its line.
\set ON_ERROR_STOP 0
insert into auth.users(id,email,raw_user_meta_data) values
 ('11111111-1111-4111-8111-111111111111','a@x.test','{"username":"Alice"}'),
 ('22222222-2222-4222-8222-222222222222','b@x.test','{"username":"Bobby"}');
-- Alice, signed in
set role authenticated; set request.jwt.claim.sub='11111111-1111-4111-8111-111111111111';
select public.save_look('{"theme":"Night","accent":"pink","effects":"low","evil":"<script>","size":"huge","cursors":false}');
select look, theme from public.user_settings;  -- RLS: only own row
select public.save_look('[1,2]');  -- expect error
-- direct writes must fail
update public.user_settings set look='{}' ;
insert into public.game_scores(user_id,game,score,duration_ms) values('11111111-1111-4111-8111-111111111111','glide',99999,1);
insert into public.profile_styles(user_id) values('11111111-1111-4111-8111-111111111111');
select count(*) from public.game_sessions;  -- no grant: error
-- start a round and try an impossible score straight away
select public.start_game('glide') as sid \gset
select public.submit_score(:'sid', 5000);  -- impossible after ~0s: error
select public.submit_score(:'sid', 0);  -- too short (<1s): error
reset role;
update public.game_sessions set started_at=now()-interval '20 seconds';
set role authenticated; set request.jwt.claim.sub='11111111-1111-4111-8111-111111111111';
select public.submit_score(:'sid', 1300);  -- 20s*60+30=1230 max: error
select public.submit_score(:'sid', 1200);  -- ok
select public.submit_score(:'sid', 1100);  -- already saved: error
select public.start_game('chess');  -- unknown: error
select * from public.game_leaderboard;
-- profile style
select public.edit_profile_style('golden','pink',E'  hello\u0007 <b>world</b>  ',array['games','about'],'glide');
select banner,accent,mood,sections,showcase from public.profile_styles;
select public.edit_profile_style('starfield','pink','x',null,null);  -- locked: error
select public.edit_profile_style('lagoon','pink','x',array['about','about'],null);  -- dup: error
select public.edit_profile_style('lagoon','hotpink','x',null,null);  -- bad accent: error
select public.edit_profile_style('lagoon','pink',repeat('x',81),null,null);  -- too long: error
-- Bob as anon can read leaderboards and styles but cannot call RPCs
reset role; set role anon; set request.jwt.claim.sub='';
select username,score from public.game_leaderboard;
select mood from public.profile_styles;
select public.start_game('pop');  -- error
reset role;
