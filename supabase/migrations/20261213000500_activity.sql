-- Threads with posts from members in the last seven days, for the "Active this week" widget.
-- Posts by the house account and bots do not count, so a bot cannot make a thread look busy.
create view public.active_threads with (security_barrier=true) as
 select d.id,d.title,d.board,d.board_id,d.username,d.author_role,d.last_post_at,w.posts,w.people
 from public.discussions d cross join lateral (
  select count(*) posts,count(distinct p.author) people
  from public.posts p join public.profiles a on a.id=p.author
  where p.thread_id=d.id and p.deleted_at is null and p.created_at>now()-interval '7 days'
   and not internal.system_role(a.role)) w
 where w.posts>0;
revoke all on public.active_threads from public,anon,authenticated;
grant select on public.active_threads to anon,authenticated,service_role;
