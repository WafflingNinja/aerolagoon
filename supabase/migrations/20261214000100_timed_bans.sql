-- Timed bans with a message for the member.
--
-- bans.reason is the message the banned member sees. bans.expires_at is null for a permanent ban.
-- A cron job deletes bans that have run out, so every existing "exists(select from public.bans ...)"
-- check keeps working without change. is_banned() also checks the time, so a ban ends on the minute
-- even between cron runs.

alter table public.bans add column if not exists expires_at timestamptz;
alter table public.bans add constraint bans_expiry_after_start check(expires_at is null or expires_at>created_at);

create or replace function internal.is_banned() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from public.bans where user_id=auth.uid() and (expires_at is null or expires_at>now()))
$$;

create function internal.expire_bans() returns void language sql security definer set search_path='' as $$
 delete from public.bans where expires_at<=now()
$$;
revoke all on function internal.expire_bans() from public,anon,authenticated;
select cron.schedule('lagoon-expire-bans','*/5 * * * *','select internal.expire_bans()');

-- moderate() gains "until": the end of a ban, or null for a permanent ban. Other actions ignore it.
drop function public.moderate(text,text,text);
create function public.moderate(action text, target text, detail text default '', until timestamptz default null)
returns void language plpgsql security definer set search_path='' as $$
declare u uuid=internal.actor('moderator'); affected uuid;link text;other_role text;is_admin boolean;tid bigint;label text;
begin
 select role='admin' into is_admin from public.profiles where id=u;
 label='moderated your account or content: '||action;
 case action
 when 'lock','unlock','pin','unpin','move','delete thread','restore thread' then
  update public.threads set locked=case when action in ('lock','unlock') then action='lock' else locked end,
  pinned=case when action in ('pin','unpin') then action='pin' else pinned end,
  board_id=case when action='move' then detail::bigint else board_id end,
  deleted_at=case action when 'delete thread' then now() when 'restore thread' then null else deleted_at end
  where id=target::bigint returning author,id into affected,tid;
  link=case when action='delete thread' then 'forums' else 'thread/'||tid end;
 when 'delete post','restore post' then
  update public.posts set deleted_at=case when action='delete post' then now() end where id=target::bigint and not op returning author,thread_id into affected,tid;
  link='thread/'||tid;
 when 'remove shout' then delete from public.shouts where id=target::bigint returning author into affected;link='home';
 when 'pending','resolved','dismissed' then update public.reports set state=action,notes=detail where id=moderate.target::bigint;
 when 'ban','unban','promote','demote','reset profile' then
  select role into other_role from public.profiles where id=target::uuid for update;
  if not found or u=target::uuid or other_role='admin' or (not is_admin and (other_role<>'member' or action not in ('ban','unban'))) then raise exception 'Permission denied' using errcode='42501';end if;
  affected=target::uuid;link='member/'||target;
  case action
  when 'ban' then
   if until is not null and until<=now()+interval '1 minute' then raise exception 'Choose an end time in the future.';end if;
   insert into public.bans(user_id,actor,reason,created_at,expires_at) values(affected,u,trim(detail),now(),until)
    on conflict(user_id) do update set actor=u,reason=excluded.reason,created_at=now(),expires_at=excluded.expires_at;
   update public.user_settings set last_seen=null where user_id=affected;
   label=case when until is null then 'banned your account permanently.'
    else 'suspended your account until '||to_char(until at time zone 'UTC','DD Mon YYYY HH24:MI')||' UTC.' end;
  when 'unban' then delete from public.bans where user_id=affected;
  when 'reset profile' then update public.profiles set avatar='buddy',signature='',bio='' where id=affected;
  else update public.profiles set role=case action when 'promote' then 'moderator' else 'member' end where id=affected;
  end case;
 else raise exception 'Invalid action';end case;
 if not found then raise exception 'Target not found.';end if;
 perform internal.notify(affected,u,label,link);
 insert into public.moderation_logs(actor,action,target) values(u,action,left(target,50));
end $$;
revoke execute on function public.moderate(text,text,text,timestamptz) from public,anon;
grant execute on function public.moderate(text,text,text,timestamptz) to authenticated;
