alter table public.profiles
 add column avatar text not null default 'buddy' check(avatar in ('buddy','dolphin','fish','clownfish','clover','star','globe','heart','drop')),
 add column bio text not null default '' check(length(bio)<=600),
 add column signature text not null default '' check(length(signature)<=160),
 add column demo boolean not null default false;
create table public.user_settings(
 user_id uuid primary key references public.profiles on delete cascade,
 status text not null default 'Online' check(status in ('Online','Away','Busy','Appear Offline')),
 last_seen timestamptz, theme text not null default 'Day' check(theme in ('Day','Sunset')),
 sound boolean not null default false
);
alter table public.user_settings enable row level security;
revoke all on public.user_settings from public,anon,authenticated;
grant all on public.user_settings to service_role;
grant select on public.user_settings to authenticated;
create policy personal on public.user_settings for select to authenticated using(user_id=(select auth.uid()));
create function internal.signup() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.profiles(id,username) values(new.id,trim(new.raw_user_meta_data->>'username'));
 insert into public.user_settings(user_id) values(new.id);
 return new;
end $$;
create trigger signup after insert on auth.users for each row execute function internal.signup();
create function internal.actor(required_role text default 'member') returns uuid language plpgsql stable security definer set search_path='' as $$
declare u uuid=auth.uid();
begin
 if not exists(select 1 from public.profiles where id=u and (role='admin' or role=required_role or required_role='member')) then raise exception 'Permission denied' using errcode='42501'; end if;
 return u;
end $$;
create function public.preferences(p_status text default null,p_theme text default null,p_sound boolean default null,p_online boolean default true) returns void language plpgsql security definer set search_path='' as $$
declare u uuid=internal.actor();
begin
 update public.user_settings set status=coalesce(p_status,status),theme=coalesce(p_theme,theme),sound=coalesce(p_sound,sound),last_seen=case when p_online then now() end where user_id=u;
end $$;
create function public.edit_profile(p_avatar text,p_bio text,p_signature text) returns void language plpgsql security definer set search_path='' as $$
declare u uuid=internal.actor();
begin update public.profiles set avatar=p_avatar,bio=p_bio,signature=p_signature where id=u; end $$;
create view public.presence with (security_barrier=true) as
 select user_id,case when status<>'Appear Offline' and last_seen>now()-interval '3 minutes' then status else 'Offline' end status from public.user_settings;
create function internal.rank_for(n bigint) returns text immutable language sql set search_path='' as $$
 select case when n>=150 then 'Sky Whale' when n>=75 then 'Dolphin' when n>=30 then 'Clownfish' when n>=10 then 'Goldfish' else 'Plankton' end
$$;
create view public.members as select p.*,s.status from public.profiles p join public.presence s on s.user_id=p.id;
grant select on public.members,public.presence to authenticated,anon,service_role;
create function public.login_email(handle text) returns text language sql stable security definer set search_path='' as $$
 select u.email from auth.users u join public.profiles p on p.id=u.id where lower(p.username)=lower(handle)
$$;
revoke execute on function public.login_email(text),public.preferences(text,text,boolean,boolean),public.edit_profile(text,text,text) from public,anon,authenticated;
grant execute on function public.login_email(text) to service_role;
grant execute on function public.preferences(text,text,boolean,boolean),public.edit_profile(text,text,text) to authenticated;
