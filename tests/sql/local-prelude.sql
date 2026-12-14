-- Stand-ins for the parts of Supabase the migrations expect (roles, auth, cron), so the
-- migrations can be applied to a plain local Postgres for checks. Never run this on a project.
do $$ begin if not exists(select from pg_roles where rolname=$q$anon$q$) then create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls; end if; end $$;
create schema auth; create schema extensions; create schema cron;
create table auth.users(id uuid primary key default gen_random_uuid(), instance_id uuid, aud text, role text, updated_at timestamptz, confirmation_token text, recovery_token text, email_change_token_new text, email_change text, email text, raw_user_meta_data jsonb default '{}', raw_app_meta_data jsonb default '{}', created_at timestamptz default now(), email_confirmed_at timestamptz, encrypted_password text, banned_until timestamptz);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true),'')::uuid $$;
create function auth.role() returns text language sql stable as $$ select current_setting('request.jwt.claim.role', true) $$;
create function auth.jwt() returns jsonb language sql stable as $$ select '{}'::jsonb $$;
create function cron.schedule(a text,b text,c text) returns bigint language sql as $$ select 1::bigint $$;
create function cron.unschedule(a text) returns boolean language sql as $$ select true $$;
grant usage on schema auth to anon, authenticated, service_role;
create publication supabase_realtime;
