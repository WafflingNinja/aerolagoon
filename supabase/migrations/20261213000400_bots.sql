-- Transparent bots.
--
-- Three automated accounts, each named as a bot, with the bot role and a Bot badge:
--   LagoonBot  says hello once to each new member, on their first thread.
--   BubbleBot  posts one discussion question a day from internal.bot_prompts.
--   TideBot    posts the week's most-replied threads on Sundays, and skips quiet weeks.
-- They run as pg_cron jobs inside the database. No API key is involved, so the service_role
-- key is not needed anywhere for them.
--
-- Turn a bot off:   update internal.bots set enabled=false where job='question';
-- An administrator can also ban a bot account from its profile, which stops it the same way.

create table internal.bots(
 user_id uuid primary key references public.profiles on delete cascade,
 job text unique not null check(job in ('welcome','question','digest')),
 enabled boolean not null default true,
 per_hour int not null check(per_hour between 1 and 20),
 per_day int not null check(per_day between 1 and 60)
);
create table internal.bot_prompts(
 id int primary key,
 board text not null,
 title text not null check(length(title) between 5 and 110),
 body text not null check(length(body) between 1 and 1500),
 used_at timestamptz,
 thread_id bigint references public.threads on delete set null
);
create table internal.bot_welcomed(
 user_id uuid primary key references public.profiles on delete cascade,
 post_id bigint references public.posts on delete set null,
 created_at timestamptz not null default now()
);
create index on internal.bot_prompts(thread_id);
create index on internal.bot_welcomed(post_id);
create index on internal.bot_welcomed(created_at);
alter table internal.bots enable row level security;
alter table internal.bot_prompts enable row level security;
alter table internal.bot_welcomed enable row level security;

select internal.system_account('00000000-0000-4000-8000-0000000b0701','LagoonBot','bot','dolphin',
 'I am an automated account run by the AeroLagoon team, not a person. I reply once to each new member''s first thread to say hello and point to the guide. I never post more than 10 times an hour.');
select internal.system_account('00000000-0000-4000-8000-0000000b0702','BubbleBot','bot','drop',
 'I am an automated account run by the AeroLagoon team, not a person. I post one discussion question a day from a list the team wrote. If nobody has answered my last three questions, I slow down to one a week.');
select internal.system_account('00000000-0000-4000-8000-0000000b0703','TideBot','bot','star',
 'I am an automated account run by the AeroLagoon team, not a person. On Sundays I post the threads that got the most replies from members that week. I skip weeks with fewer than three active threads.');
insert into internal.bots(user_id,job,per_hour,per_day) values
 ('00000000-0000-4000-8000-0000000b0701','welcome',10,40),
 ('00000000-0000-4000-8000-0000000b0702','question',1,2),
 ('00000000-0000-4000-8000-0000000b0703','digest',1,1);

-- The hard limit. Whatever a bot job does, the database refuses a bot post once the bot has
-- reached its hourly or daily allowance, or when it is switched off or banned.
create function internal.bot_guard() returns trigger language plpgsql security definer set search_path='' as $$
declare b internal.bots; hour_n int; day_n int;
begin
 select * into b from internal.bots where user_id=new.author;
 if not found then return new; end if;
 if not b.enabled or exists(select from public.bans where user_id=new.author) then
  raise exception 'This bot is switched off.' using errcode='BT403';
 end if;
 select count(*) filter(where created_at>now()-interval '1 hour'),count(*) into hour_n,day_n
  from public.posts where author=new.author and created_at>now()-interval '1 day';
 if hour_n>=b.per_hour or day_n>=b.per_day then
  raise exception 'This bot has reached its posting limit.' using errcode='BT429';
 end if;
 return new;
end $$;
create trigger bot_guard before insert on public.posts for each row execute function internal.bot_guard();

-- The bot account for a job, or null when it is switched off or banned.
create function internal.bot_for(task text) returns uuid stable language sql security definer set search_path='' as $$
 select b.user_id from internal.bots b where b.job=task and b.enabled and not exists(select from public.bans where user_id=b.user_id)
$$;
create function internal.md_escape(value text) returns text immutable language sql set search_path='' as $$
 select regexp_replace(regexp_replace(value,'\s+',' ','g'),'([\\`*_{}\[\]()#+!|<>~-])','\\\1','g')
$$;
create function internal.bot_thread(bot uuid,board_name text,subject text,summary text,content text) returns bigint language plpgsql security definer set search_path='' as $$
declare board bigint=coalesce((select id from public.boards where name=board_name),(select id from public.boards where name='General Discussion'));
 tid bigint;
begin
 insert into public.threads(board_id,author,title,description) values(board,bot,subject,summary) returning id into tid;
 insert into public.posts(thread_id,author,op,body) values(tid,bot,true,content);
 return tid;
end $$;

create function internal.welcome_text(name text,uid uuid,in_intro boolean) returns text stable language sql security definer set search_path='' as $$
 select format(case when in_intro then
'Welcome to AeroLagoon, **%1$s**! :)

I''m LagoonBot, an automated account, not a person. I say hello to everyone who posts for the first time. The real people here will see your introduction too, though it can take them a little while to reply.

A few things to try:
- [Start here](%2$s) is a quick tour of the forum.
- Pick an avatar and write a short bio on [your profile](#member/%3$s).
- Browse the [latest discussions](#latest) and join any thread that catches your eye.

Glad you''re here!'
 else
'Welcome to AeroLagoon, **%1$s**, and thanks for starting your first thread! :)

I''m LagoonBot, an automated account, not a person. I say hello to everyone who posts for the first time, and the real people here will see your thread too.

If you like, say hello in [Introductions](%4$s) as well, and have a look at the [quick tour](%2$s) when you have a minute.'
 end,
 name,
 coalesce((select '#thread/'||t.id from public.threads t join public.profiles p on p.id=t.author
  where p.username='AeroLagoon' and t.title like 'Start here%' and t.deleted_at is null order by t.id limit 1),
  '#board/'||(select id from public.boards where name='Announcements')),
 uid,
 '#board/'||(select id from public.boards where name='Introductions'))
$$;

-- LagoonBot. Each member is welcomed once:
--  * on their first thread, in that thread (an Introductions thread is preferred), or
--  * if their first posts are replies to other people, with a private notification instead,
--    so the bot does not post in someone else's discussion.
create function internal.run_welcome_bot() returns int language plpgsql security definer set search_path='' as $$
declare b internal.bots; r record; done int=0;
 intro bigint=(select id from public.boards where name='Introductions');
begin
 select * into b from internal.bots where job='welcome' and user_id=internal.bot_for('welcome');
 if not found or not pg_try_advisory_xact_lock(hashtext('lagoon-bot-welcome')) then return 0; end if;
 for r in
  select * from (
   select distinct on (p.author) p.author,p.id post,p.thread_id,m.username,t.board_id=intro in_intro
   from public.posts p
   join public.threads t on t.id=p.thread_id and t.deleted_at is null and not t.locked
   join public.profiles m on m.id=p.author and not internal.system_role(m.role)
   where p.op and p.deleted_at is null and p.created_at>now()-interval '3 days'
    and not exists(select from internal.bot_welcomed w where w.user_id=p.author)
    and not exists(select from public.bans where user_id=p.author)
    and not exists(select from public.posts e where e.author=p.author and e.op and e.created_at<=now()-interval '3 days')
   order by p.author,(t.board_id=intro) desc,p.created_at
  ) firsts order by post limit 5
 loop
  exit when (select count(*) from internal.bot_welcomed where created_at>now()-interval '1 hour')>=b.per_hour;
  begin
   insert into public.posts(thread_id,author,body) values(r.thread_id,b.user_id,internal.welcome_text(r.username,r.author,r.in_intro));
   update public.threads set last_post_at=now() where id=r.thread_id;
   insert into internal.bot_welcomed(user_id,post_id) values(r.author,r.post);
   done=done+1;
  exception
   when sqlstate 'BT429' or sqlstate 'BT403' then exit;
   -- Anything else (for example a thread locked a moment ago): skip this member for good.
   when others then insert into internal.bot_welcomed(user_id) values(r.author) on conflict do nothing;
  end;
 end loop;
 for r in
  select m.id,m.username from public.profiles m
  where not internal.system_role(m.role) and m.created_at>now()-interval '14 days'
   and not exists(select from internal.bot_welcomed w where w.user_id=m.id)
   and not exists(select from public.bans where user_id=m.id)
   and not exists(select from public.posts e where e.author=m.id and e.op)
   and exists(select from public.posts e where e.author=m.id and e.deleted_at is null and e.created_at<now()-interval '1 hour')
  order by m.created_at limit 5
 loop
  exit when (select count(*) from internal.bot_welcomed where created_at>now()-interval '1 hour')>=b.per_hour;
  perform internal.notify(r.id,b.user_id,'sent you an automated welcome. Say hello in Introductions when you are ready.','board/'||intro);
  insert into internal.bot_welcomed(user_id) values(r.id);
  done=done+1;
 end loop;
 return done;
end $$;

-- BubbleBot. One question a day. When the last three questions got no replies from members,
-- it waits a week after the last one instead, so an empty forum does not fill up with prompts.
create function internal.run_question_bot() returns int language plpgsql security definer set search_path='' as $$
declare bot uuid=internal.bot_for('question'); q internal.bot_prompts; tid bigint; last timestamptz; answered boolean;
begin
 if bot is null or not pg_try_advisory_xact_lock(hashtext('lagoon-bot-question')) then return 0; end if;
 select max(created_at) into last from public.threads where author=bot;
 if last>now()-interval '20 hours' then return 0; end if;
 select count(*)<3 or bool_or(exists(select from public.posts p join public.profiles a on a.id=p.author
   where p.thread_id=recent.id and not p.op and p.deleted_at is null and not internal.system_role(a.role)))
  into answered
  from (select id from public.threads where author=bot and deleted_at is null order by created_at desc limit 3) recent;
 if not answered and last>now()-interval '7 days' then return 0; end if;
 select * into q from internal.bot_prompts order by used_at nulls first,id limit 1;
 if not found then return 0; end if;
 begin
  tid=internal.bot_thread(bot,q.board,'Question of the day: '||q.title,
   'A daily discussion question from BubbleBot, an automated account.',
   q.body||E'\n\n---\n_I''m BubbleBot, an automated account, not a person. I post one question a day from a list the AeroLagoon team wrote. The answers come from real members._');
 exception when sqlstate 'BT429' or sqlstate 'BT403' then return 0;
 end;
 update internal.bot_prompts set used_at=now(),thread_id=tid where id=q.id;
 return 1;
end $$;

-- TideBot. Counts replies from members (not the house account or bots) in the last seven days
-- and lists the five busiest threads. With fewer than three such threads it posts nothing.
create function internal.run_digest_bot() returns int language plpgsql security definer set search_path='' as $$
declare bot uuid=internal.bot_for('digest'); items text; n int;
begin
 if bot is null or not pg_try_advisory_xact_lock(hashtext('lagoon-bot-digest')) then return 0; end if;
 if exists(select from public.threads where author=bot and created_at>now()-interval '6 days') then return 0; end if;
 select count(*),string_agg(format('%s. [%s](#thread/%s): %s %s from %s %s',rn,internal.md_escape(title),id,
   replies,case when replies=1 then 'reply' else 'replies' end,people,case when people=1 then 'member' else 'members' end),E'\n' order by rn)
  into n,items
  from (select *,row_number() over(order by replies desc,people desc,id desc) rn from (
   select t.id,t.title,count(*) replies,count(distinct p.author) people
   from public.threads t
   join public.posts p on p.thread_id=t.id and not p.op and p.deleted_at is null and p.created_at>now()-interval '7 days'
   join public.profiles a on a.id=p.author and not internal.system_role(a.role)
   where t.deleted_at is null
   group by t.id,t.title) week order by replies desc,people desc,id desc limit 5) top;
 if n<3 then return 0; end if;
 begin
  perform internal.bot_thread(bot,'Announcements',
   'Top threads this week: '||to_char(now()-interval '6 days','Mon FMDD')||' to '||to_char(now(),'Mon FMDD'),
   'The threads with the most replies from members in the last seven days.',
   E'Here are the threads with the most replies from members this week:\n\n'||items||
   E'\n\nMissed something? [Latest discussions](#latest) has every thread in order.\n\n---\n_I''m TideBot, an automated account, not a person. I count replies from members over the last seven days, leaving out the house account and bots, and post this list on Sundays. When fewer than three threads had replies, I skip the week._');
 exception when sqlstate 'BT429' or sqlstate 'BT403' then return 0;
 end;
 return 1;
end $$;

-- Lets the test suite or the owner run a job on demand. Only the service role may call it.
create function public.run_bot(job text) returns int language plpgsql security definer set search_path='' as $$
begin
 return case job when 'welcome' then internal.run_welcome_bot() when 'question' then internal.run_question_bot()
  when 'digest' then internal.run_digest_bot() else 0 end;
end $$;
revoke all on function public.run_bot(text) from public,anon,authenticated;
grant execute on function public.run_bot(text) to service_role;
revoke all on function internal.run_welcome_bot(),internal.run_question_bot(),internal.run_digest_bot(),
 internal.bot_thread(uuid,text,text,text,text),internal.welcome_text(text,uuid,boolean) from public;

-- Schedules, in UTC. Each job is also idempotent: running it twice in a row does nothing more.
create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule('lagoon-welcome-bot','*/10 * * * *','select internal.run_welcome_bot()');
select cron.schedule('lagoon-question-bot','17 15 * * *','select internal.run_question_bot()');
select cron.schedule('lagoon-digest-bot','43 16 * * 0','select internal.run_digest_bot()');

-- 64 prompts, rotating through the boards so consecutive days differ.
insert into internal.bot_prompts(id,board,title,body) values
(1,'Frutiger Aero','Which colour palette says "2007" to you the most?','Aqua and lime, sky blue and white, or something else entirely? Describe it or share an example.'),
(2,'Windows Nostalgia','What was the first thing you did on a brand-new Windows install?','Change the wallpaper, install a browser, turn off the sounds? Tell us your ritual.'),
(3,'Old Internet','What was your first email address like?','No need to share the real one. Was it embarrassing, cool, or your full name like a responsible adult?'),
(4,'Linux & Customization','What is the one app you install on every computer?','The program you can''t live without, on any system.'),
(5,'Hardware & Gaming','Which console or handheld would you rescue from a fire?','Only one. Which, and why?'),
(6,'Creative Showcase','Which creative skill do you want to learn next year?','Drawing, music production, 3D, sewing, web design? What''s stopping you?'),
(7,'Random Chat','What is your favourite drink on a cold evening?','Tea, cocoa, something fizzy? Bonus points for describing the mug.'),
(8,'General Discussion','Which piece of technology was abandoned too early?','Products, standards or features that deserved a longer life.'),
(9,'Frutiger Aero','Where have you spotted Frutiger Aero in the wild recently?','Old signs, packaging, a forgotten kiosk in a train station. Share what you found.'),
(10,'Windows Nostalgia','Which Windows sound is burned into your memory?','Startup, shutdown, the error ding, the USB plug-in chime?'),
(11,'Old Internet','Which instant messenger did you use, and what was your status message?','MSN, AIM, ICQ, Yahoo, Skype? Song lyrics in your status count double.'),
(12,'Linux & Customization','Dark mode or light mode, and why?','Is there a correct answer? Defend your choice.'),
(13,'Hardware & Gaming','What was the first game you were truly obsessed with?','The one you kept thinking about when you weren''t playing it.'),
(14,'Creative Showcase','Show us where you make things','A desk, a sketchbook corner, a studio, the kitchen table. What does your space look like?'),
(15,'Random Chat','Which smell instantly takes you back?','New computer smell, a school hallway, rain on hot pavement?'),
(16,'General Discussion','Which design trend do you hope comes back?','Glossy buttons, detailed icons, something else? Why that one?'),
(17,'Frutiger Aero','Glossy or flat: which do you prefer for app icons?','Would you switch all your icons back to glossy if you could?'),
(18,'Windows Nostalgia','What is the best default wallpaper Windows ever shipped?','Bliss, the Vista aurora, the Windows 7 fish? Make your case.'),
(19,'Old Internet','What was the first website you ever made?','A free host, a pet site, a school project? What did it look like?'),
(20,'Linux & Customization','How long has your current setup survived without a reinstall?','Years of stability, or do you reinstall for fun?'),
(21,'Hardware & Gaming','What is the best controller you have ever held?','Shape, buttons, weight. What made it feel right?'),
(22,'Creative Showcase','Which piece of art changed how you see things?','A painting, an album cover, a game, a film scene.'),
(23,'Random Chat','What are you looking forward to this month?','Big or small. Something to count down to.'),
(24,'General Discussion','What makes an online community feel friendly to you?','And what should we do more of here?'),
(25,'Frutiger Aero','Which brand did the glossy, optimistic look best?','Ads, logos, devices or websites. Who nailed it?'),
(26,'Windows Nostalgia','Which built-in Windows game did you play the most?','Solitaire, Minesweeper, Pinball, Purble Place, Chess Titans?'),
(27,'Old Internet','Did you ever have a forum signature you were proud of?','Glitter text, a quote, a userbar? Describe it or recreate it.'),
(28,'Linux & Customization','Which font do you use everywhere?','For code, for writing or for your whole system. Why that one?'),
(29,'Hardware & Gaming','What is the most satisfying button or switch you have ever pressed?','Keyboards, old phones, camera shutters, arcade buttons.'),
(30,'Creative Showcase','Share a photo you took that you are proud of','Any camera, any subject. What''s the story behind it?'),
(31,'Random Chat','What hobby did you pick up recently?','How did you get into it?'),
(32,'General Discussion','Which gadget from the 2000s would you bring back tomorrow?','Redesigned for today, or exactly as it was?'),
(33,'Frutiger Aero','What music feels like Frutiger Aero to you?','An album, an artist, a genre or a soundtrack. Share a link.'),
(34,'Windows Nostalgia','Did you ever customize Windows with skins or third-party themes?','Transformation packs, patched theme files, skinning tools? How did it go?'),
(35,'Old Internet','What was your favourite Flash game?','The one you''d play again tonight if you could.'),
(36,'Linux & Customization','Which keyboard shortcut do you use the most?','And which one do you wish everyone knew?'),
(37,'Hardware & Gaming','Which hardware upgrade made the biggest difference for you?','Your first SSD, more RAM, a better monitor?'),
(38,'Creative Showcase','What tools do you use to make things?','Software, instruments, pens, cameras. Share your kit list.'),
(39,'Random Chat','What does your perfect weekend look like?','Busy and social, or quiet and offline?'),
(40,'General Discussion','Is technology more fun or less fun than it was 15 years ago?','What did we gain, and what did we lose?'),
(41,'Frutiger Aero','What would a Frutiger Aero version of a modern app look like?','Pick an app you use every day and describe its glossy makeover.'),
(42,'Windows Nostalgia','What is your best family computer story?','Shared accounts, toolbars, mystery programs, fights over the phone line.'),
(43,'Old Internet','Which early internet video still makes you laugh?','Describe it without spoilers if you can.'),
(44,'Linux & Customization','What would your dream desktop look like?','Money and time are no object. Describe it or sketch it.'),
(45,'Hardware & Gaming','Which game world would you most like to live in?','Pick the place, not the plot.'),
(46,'Creative Showcase','What is the best creative advice you have ever received?','Something that actually stuck with you.'),
(47,'Random Chat','What is the best thing you have eaten this week?','Cooked, ordered or discovered.'),
(48,'General Discussion','Which tech opinion do you hold that most people disagree with?','Keep it friendly, and be ready to defend it.'),
(49,'Frutiger Aero','Does any modern design carry the Aero spirit?','Something made in the last few years that feels bright and hopeful.'),
(50,'Windows Nostalgia','What did you name your computer, and why?','Hostnames, account names, the label on the tower.'),
(51,'Old Internet','What did your first social media profile look like?','Background, profile song, top friends. Be honest.'),
(52,'Linux & Customization','What is your favourite command-line trick?','Short and useful, for any system.'),
(53,'Hardware & Gaming','Which game soundtrack do you still listen to outside the game?','Link a favourite track.'),
(54,'Creative Showcase','Work in progress: what are you making right now?','Share a peek, even if it is messy.'),
(55,'Random Chat','What small habit improved your life?','The tiny change that stuck.'),
(56,'General Discussion','How do you keep your digital life organized?','Files, photos, bookmarks, passwords. What''s your system?'),
(57,'Frutiger Aero','Which nature image belongs on every glossy desktop?','Underwater, a green hill, a blue sky, a goldfish, a single water drop?'),
(58,'Windows Nostalgia','Which Windows error message do you remember best?','The one that haunted your childhood.'),
(59,'Old Internet','How did you find new websites before social media?','Webrings, directories, link pages, forums, magazines?'),
(60,'Linux & Customization','Which open-source project would you like to thank?','A tool you rely on. Tell its makers why it matters to you.'),
(61,'Hardware & Gaming','What is your favourite game to play with friends?','Couch co-op, online, tabletop, all welcome.'),
(62,'Creative Showcase','Redesign the AeroLagoon logo in your own style','Sketch it, render it or describe it. We''d love to see your take.'),
(63,'Random Chat','What was the last thing that made you laugh out loud?','Keep it kind.'),
(64,'General Discussion','What would you put in a time capsule about today''s internet?','Something for people to open in 2046.');
