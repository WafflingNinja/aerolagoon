-- Checks for 20261217000100_login_throttle.sql on a throwaway local Postgres.
-- Apply tests/sql/local-prelude.sql and every migration first (see docs/TESTING.md), then run
-- this file with psql and compare each result or ERROR with the comment on its line.
\set ON_ERROR_STOP 0
insert into auth.users(id,email,raw_user_meta_data,email_confirmed_at) values
 ('55555555-5555-4555-8555-555555555555','e@x.test','{"username":"Erin"}',now());
set role anon;
select public.login_gate('Erin', '198.51.100.1');  -- permission denied
set role authenticated;
select public.login_gate('Erin', '198.51.100.1');  -- permission denied
reset role;
set role service_role;
select public.login_gate('erin', '198.51.100.1');  -- e@x.test (any letter case)
select public.login_gate('Nobody', '198.51.100.1') is null as unknown;  -- t
select count(*) from (select public.login_gate('Erin', '198.51.100.2') from generate_series(1,9)) s;  -- 9
select public.login_gate('ERIN', '198.51.100.3');  -- ERROR: Too many login attempts (11th for Erin)
select public.login_gate('Nobody', '198.51.100.3') is null as other_name_still_allowed;  -- t
select count(*) from (select public.login_gate('Name' || g, '203.0.113.9') from generate_series(1,30) g) s;  -- 30
select public.login_gate('Fresh', '203.0.113.9');  -- ERROR: Too many login attempts (31st from one address)
select public.login_gate('Fresh', null) is null as no_address_still_allowed;  -- t
select public.login_gate(repeat('a', 25), null) is null as too_long;  -- t
reset role;
select count(*) as recorded from internal.login_attempts;  -- 43
update internal.login_attempts set at = now() - interval '16 minutes' where lower(handle) = 'erin';
set role service_role;
select public.login_gate('Erin', '198.51.100.4');  -- e@x.test (window has passed)
reset role;
update internal.login_attempts set at = now() - interval '2 days';
set role service_role;
select public.login_gate('Erin', null);  -- e@x.test
reset role;
select count(*) as kept from internal.login_attempts;  -- 1 (older than a day removed)
