-- Views in public are owned by postgres, so they read and write their base tables without RLS.
-- presence, shout_history and board_stats are simple enough to be auto-updatable. On a project
-- that still applies Supabase's default API grants, anon and authenticated received INSERT,
-- UPDATE and DELETE on every view, which let anyone with the public key forge shouts as another
-- member, rewrite boards and delete every member's settings. Views are read-only: grant SELECT
-- explicitly and nothing else, whatever the project's default grants are.
do $$
declare v text;
begin
 for v in select c.relname from pg_class c join pg_namespace n on n.oid=c.relnamespace
  where n.nspname='public' and c.relkind in ('v','m') loop
  execute format('revoke all on public.%I from public,anon,authenticated',v);
 end loop;
end $$;
grant select on public.presence,public.members,public.discussions,public.board_stats,public.entries,
 public.shout_history,public.community to anon,authenticated;
grant select on public.inbox,public.recycle_bin to authenticated;
-- New objects must not inherit broad grants either: each migration grants what it needs.
alter default privileges in schema public revoke all on tables from anon,authenticated;
alter default privileges in schema public revoke all on functions from anon,authenticated;
alter default privileges in schema public revoke all on sequences from anon,authenticated;
