-- public.rls_auto_enable() is Supabase's own event-trigger function: it switches on row level
-- security for every new table in public. It is not part of our migrations, but because it sits in
-- public, the API listed it as callable by guests and members. An event-trigger function cannot run
-- outside its trigger, so this was never usable, but nobody needs to call it, so take the right
-- away. The event trigger itself keeps working. Plain local Postgres has no such function.
do $$
begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
end $$;
