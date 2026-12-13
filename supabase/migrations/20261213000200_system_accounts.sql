-- Official and automated accounts.
--
-- Two new roles mark accounts that are not ordinary members:
--   staff: the house account "AeroLagoon", written by the people who run the site.
--   bot:   automated accounts. Their posts come from pg_cron jobs inside the database.
-- Both get a visible badge in the interface. Neither can sign in: they have no email address
-- and no password, so Supabase Auth has nothing to check a login against.

alter table public.profiles drop constraint profiles_role_check;
alter table public.profiles add constraint profiles_role_check
 check(role in ('member','moderator','admin','staff','bot'));

create function internal.system_role(r text) returns boolean immutable language sql set search_path='' as $$
 select r in ('staff','bot')
$$;

-- Members cannot register names that look official or automated. System accounts are created
-- with provider "system" in app metadata, which only the database and the service role can set.
create or replace function internal.signup() returns trigger language plpgsql security definer set search_path='' as $$
declare name text=trim(new.raw_user_meta_data->>'username');
begin
 if coalesce(new.raw_app_meta_data->>'provider','')<>'system'
  and lower(name) ~ '(aerolagoon|lagoon_?team|bot_?[0-9]*$)' then
  raise exception 'That username is reserved.' using errcode='23514';
 end if;
 insert into public.profiles(id,username) values(new.id,name);
 insert into public.user_settings(user_id) values(new.id);
 return new;
end $$;

-- Requests from signed-in people can never turn an account into a system account or back.
-- The owner can still change roles in the SQL editor, where no user is signed in.
create function internal.guard_role() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is not null and new.role<>old.role
  and (internal.system_role(old.role) or internal.system_role(new.role)) then
  raise exception 'Official and bot accounts keep their role.' using errcode='42501';
 end if;
 return new;
end $$;
create trigger guard_role before update of role on public.profiles for each row execute function internal.guard_role();

-- Nobody reads notifications or private messages sent to system accounts.
create or replace function internal.notify(recipient uuid,by_user uuid,what text,link text) returns void language plpgsql security definer set search_path='' as $$
begin
 if recipient<>by_user and not exists(select from public.profiles where id=recipient and internal.system_role(role)) then
  insert into public.notifications(user_id,actor,label,target) values(recipient,by_user,what,link);
 end if;
end $$;
create function internal.no_system_mail() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if exists(select from public.profiles where id=new.user_id and internal.system_role(role)) then
  raise exception 'Official and bot accounts cannot receive private messages. Message an administrator instead.';
 end if;
 return new;
end $$;
create trigger no_system_mail before insert on public.conversation_members for each row execute function internal.no_system_mail();

-- Creates an account that cannot sign in. The empty strings keep Supabase Auth's admin listing
-- working: it cannot read NULL in its token columns.
create function internal.system_account(uid uuid,name text,kind text,picture text,about text) returns void language plpgsql security definer set search_path='' as $$
begin
 insert into auth.users(id,instance_id,aud,role,email,encrypted_password,raw_app_meta_data,raw_user_meta_data,
  created_at,updated_at,confirmation_token,recovery_token,email_change_token_new,email_change)
 values(uid,'00000000-0000-0000-0000-000000000000','authenticated','authenticated',null,'',
  jsonb_build_object('provider','system','providers',jsonb_build_array()),jsonb_build_object('username',name),
  now(),now(),'','','','');
 update public.profiles set role=kind,avatar=picture,bio=about where id=uid;
end $$;
revoke all on function internal.system_account(uuid,text,text,text,text) from public;

select internal.system_account('00000000-0000-4000-8000-00000000a1a1','AeroLagoon','staff','globe',
 'The official house account of AeroLagoon, written by the people who run the site. We use it for guides, announcements and conversation starters. It never pretends to be a regular member.');

-- Author roles for the places that show a username without a full member record.
create or replace view public.discussions with (security_barrier=true) as
 select t.id,t.title,t.description,t.author,t.created_at,t.board_id,t.pinned,t.locked,t.last_post_at,b.name board,
 (select username from public.profiles where id=t.author) username,
 (select count(*) from public.posts p where p.thread_id=t.id and not op and p.deleted_at is null) replies,
 (select count(*) from public.thread_views where thread_id=t.id) views,
 exists(select from public.bookmarks where thread_id=t.id and user_id=auth.uid()) saved,
 exists(select from public.follows where thread_id=t.id and user_id=auth.uid()) following,
 auth.uid() is not null and not exists(select from public.thread_reads where thread_id=t.id and user_id=auth.uid() and created_at>=t.last_post_at) unread,
 (select role from public.profiles where id=t.author) author_role
 from public.threads t join public.boards b on b.id=t.board_id where t.deleted_at is null;
create or replace view public.board_stats as select b.*,
 (select count(*) from public.threads t where t.board_id=b.id and t.deleted_at is null) threads,
 (select count(*) from public.posts p join public.threads t on p.thread_id=t.id where t.board_id=b.id and t.deleted_at is null and p.deleted_at is null) posts,
 (select json_build_object('title',t.title,'id',t.id,'username',m.username,'role',m.role,'at',p.created_at,'post',p.id) from public.posts p join public.threads t on p.thread_id=t.id left join public.profiles m on m.id=p.author where t.board_id=b.id and t.deleted_at is null and p.deleted_at is null order by p.created_at desc,p.id desc limit 1) latest
 from public.boards b;
-- The member total counts people, not the house account or bots.
create or replace view public.community as select
 (select count(*) from public.profiles where not internal.system_role(role)) members,
 (select count(*) from public.threads where deleted_at is null) threads,
 (select count(*) from public.posts p join public.threads t on t.id=p.thread_id where p.deleted_at is null and t.deleted_at is null) posts,
 (select count(*) from public.presence where status<>'Offline') online;
