-- Login throttle for the username-login function, from an outside review.
--
-- Before this, the function relied only on Auth's own limits. Auth counts requests per client
-- address, but every username login reaches Auth from the function, so those limits cannot tell
-- one visitor from another. public.login_gate() records each attempt and refuses once a username
-- or a client address has had too many in the last 15 minutes. It answers with SQLSTATE PT429,
-- which PostgREST turns into HTTP 429. Unknown usernames are counted the same way, so the answer
-- does not reveal whether an account exists.
create table internal.login_attempts(
  handle text not null,
  ip text,
  at timestamptz not null default now()
);
create index login_attempts_handle on internal.login_attempts(lower(handle), at);
create index login_attempts_ip on internal.login_attempts(ip, at);
create index login_attempts_at on internal.login_attempts(at);
revoke all on table internal.login_attempts from public, anon, authenticated;

-- Limits per 15 minutes: 10 attempts for one username, 30 from one client address. The address
-- comes from the function's request headers and is a best-effort extra; the per-username limit
-- is the one that cannot be avoided. Members can still log in with their email address while a
-- username is throttled.
create function public.login_gate(handle text, ip text default null) returns text
language plpgsql volatile security definer set search_path='' as $$
declare
  since timestamptz := now() - interval '15 minutes';
begin
  if login_gate.handle is null or length(login_gate.handle) > 24
     or length(coalesce(login_gate.ip, '')) > 64 then
    return null;
  end if;
  delete from internal.login_attempts a where a.at < now() - interval '1 day';
  if (select count(*) from internal.login_attempts a
        where lower(a.handle) = lower(login_gate.handle) and a.at > since) >= 10
     or (login_gate.ip is not null and (select count(*) from internal.login_attempts a
        where a.ip = login_gate.ip and a.at > since) >= 30) then
    raise sqlstate 'PT429' using message = 'Too many login attempts';
  end if;
  insert into internal.login_attempts(handle, ip) values (login_gate.handle, login_gate.ip);
  return (select u.email from auth.users u join public.profiles p on p.id = u.id
    where lower(p.username) = lower(login_gate.handle));
end $$;
revoke execute on function public.login_gate(text, text) from public, anon, authenticated;
grant execute on function public.login_gate(text, text) to service_role;
