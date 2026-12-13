-- Starter threads from the house account "AeroLagoon".
-- These are real posts by the site team, signed as the team. There are no replies here and no
-- invented members: every answer in these threads will come from a real person.
-- Board links are written as [Name]({{Board name}}); the placeholder becomes #board/<id> on insert.

create function internal.house_thread(board_name text,subject text,summary text,content text,pin boolean default false)
returns bigint language plpgsql security definer set search_path='' as $$
declare house uuid=(select id from public.profiles where username='AeroLagoon' and role='staff');
 board bigint=(select id from public.boards where name=board_name);
 b record; tid bigint;
begin
 if house is null or board is null then raise exception 'Missing house account or board %',board_name; end if;
 for b in select id,name from public.boards loop content=replace(content,'{{'||b.name||'}}','#board/'||b.id); end loop;
 insert into public.threads(board_id,author,title,description,pinned) values(board,house,subject,summary,pin) returning id into tid;
 insert into public.posts(thread_id,author,op,body) values(tid,house,true,content);
 return tid;
end $$;

select internal.house_thread('Announcements','Start here: a quick tour of AeroLagoon',
 'What everything on the site does, in five minutes. Pinned for newcomers.',
$md$Hi, and welcome! This is the AeroLagoon team. Here is a quick tour so you can find your way around.

**Boards and threads**
The forum is split into four areas: Welcome Lagoon, Nostalgia Zone, Tech & Skins and Off-Topic Ocean. Open a board, press **+ New thread**, give it a title and you're live. To answer someone, use the reply box at the bottom of a thread, or press **Quote** on a post to reply to it directly.

**Formatting**
Posts use Markdown. The toolbar above the editor inserts it for you: `**bold**`, `*italic*` and `~~underline~~`. Links and images need a full `https://` address. Press **Preview** to check a post before sending it. Classic emoticons turn into little icons too: type `:)` for :) or `<3` for <3, and try `:D`, `;)`, `:P` and `8)`.

**Reactions**
Under every post you can leave a bubble, star, heart or clover. It's a quick way to say "I liked this" without writing a reply.

**Keeping track**
- **Bookmark** a thread to save it for later.
- **Follow** a thread to be notified about new replies.
- **Unread** shows threads with posts you haven't seen yet.
- The bell in the header collects replies, quotes, reactions and messages.

**Talking to people**
- **Messages** are private conversations between two members.
- The **Live shoutbox** on the right is for quick hellos. Keep longer talks in threads so others can join later.
- The **Online now** list shows who's around. You can set yourself to Away, Busy or Appear Offline in your profile.

**Your profile**
Pick an avatar, write a short bio and add a signature from your member page. Your rank grows with your posts: Plankton, Goldfish, Clownfish, Dolphin and finally Sky Whale.

**Make it yours**
The sun button switches between the Day and Sunset themes, and the sound button turns on little interface sounds (off by default). Lagoon Radio in the right sidebar plays music while you browse, but only after you press play.

**Who is who**
Posts signed **AeroLagoon** with a **Staff** badge come from the people who run the site. Accounts with a **Bot** badge are automated helpers. They always say so, and they never pretend to be people. Everyone else is a real member.

**Keeping it friendly**
Please read the [Community Rules](#rules). If something breaks them, use **Report** on the post or profile and a moderator will take a look.

Questions? Ask in [General Discussion]({{General Discussion}}). Ideas for the site? Tell us in the "What should this forum become?" thread.$md$, true);

select internal.house_thread('Introductions','Introduce yourself!',
 'New here? Tell us who you are and what brought you to the lagoon.',
$md$Hello and welcome to AeroLagoon! :)

This place is brand new, which means every early member helps decide what it turns into. We'd love to know who you are. A few ideas to get you started, answer as many as you like:

- What should we call you?
- How did you find AeroLagoon?
- What pulls you in: Frutiger Aero, old Windows, early internet, desktop customization, something else?
- One piece of tech, music or design that instantly makes you nostalgic.
- What would you like to find here?

You can reply right here, or start your own thread in [Introductions]({{Introductions}}) if you'd like a little space of your own.

We'll go first: we're the small team behind AeroLagoon. We grew up with glossy buttons, blue skies on every screen and the sound of a messenger window popping up, and we wanted a calm, friendly corner of the web for people who miss that feeling. Glad you're here.$md$, true);

select internal.house_thread('General Discussion','What should this forum become?',
 'Your ideas, wishes and complaints about AeroLagoon. We read every reply.',
$md$AeroLagoon is only a few days old, and we'd rather build it with you than guess.

So tell us:

- What would make you come back here every week?
- Which boards are missing? Which ones could go?
- Features you'd like: profile customization, events, galleries, polls, something we haven't thought of?
- Anything that annoys you, confuses you or feels broken. Be blunt, we can take it.

We read every reply here, and when something changes because of this thread we'll say so in [Announcements]({{Announcements}}).$md$);

select internal.house_thread('General Discussion','How did you find your way here?',
 'A search, a friend, a video, a lucky click? We are curious.',
$md$Small forums mostly grow by word of mouth, so we're genuinely curious: how did you end up in the lagoon?

A search for Frutiger Aero? A friend? A video essay? A link in some other forum's signature, like it's 2006 again?

And while you're here: what other corners of the internet do you hang out in these days?$md$);

select internal.house_thread('Frutiger Aero','Show us the most Frutiger Aero image you have',
 'Bubbles, blue skies, glossy water, green hills. Post your best find.',
$md$You know the look: glossy water drops, impossible blue skies, fresh green grass, fish swimming past a translucent window, a lens flare that nobody asked for.

Show us the most Frutiger Aero image you have. Wallpapers, old ads, product boxes, screenshots, photos of a bus stop poster from 2008, all welcome.

Please link to images hosted somewhere public (the address has to start with `https://`), and say where it came from if you know. Credit the artist when you can.$md$);

select internal.house_thread('Windows Nostalgia','XP, Vista or 7: which one was home?',
 'Pick the one you grew up with, or the one you would install again tomorrow.',
$md$Everyone has one Windows that felt like home. Bliss hills? Aero glass? The Windows 7 taskbar that finally got it right?

Tell us:

- Which version was yours, and on what kind of computer?
- Your favourite default wallpaper or sound.
- One thing you miss that no modern system has.
- One thing you definitely don't miss. (Looking at you, User Account Control prompts.)$md$);

select internal.house_thread('Old Internet','Which website do you miss the most?',
 'A forum, a game site, a personal homepage. Tell us what it was like.',
$md$Plenty of the web we grew up on is gone, or survives only as a half-broken copy in an archive.

Which site do you miss the most? A forum you lived on, a flash game portal, a fan site with a visitor counter and a guestbook, a messenger, a blog host?

Tell us what it was like and why it mattered. Bonus points for the worst background music you remember an autoplaying homepage having.$md$);

select internal.house_thread('Linux & Customization','Show us your desktop',
 'Screenshots of your current setup: themes, icons, docks, widgets.',
$md$The classic forum ritual: show us your desktop!

Post a screenshot of your current setup and tell us what's in it: operating system, theme, icon pack, dock or panel, wallpaper, widgets.

It doesn't need to be Aero-themed, and it doesn't need to be impressive. A plain desktop with one good wallpaper is welcome too. Please hide anything personal (names, email, files) before you share.$md$);

select internal.house_thread('Hardware & Gaming','What is the oldest device you still use?',
 'Old laptops, MP3 players, handhelds, phones. If it still works, we want to hear about it.',
$md$Old hardware has a way of refusing to die.

What's the oldest device you still use, even occasionally? A ThinkPad, an iPod, a Nintendo DS, a CRT, a phone with a physical keyboard?

What do you use it for, and what keeps it alive? Photos very welcome.$md$);

select internal.house_thread('Hardware & Gaming','Which game had the best menu music?',
 'The track you left playing on the title screen just to listen.',
$md$We all have that one game where we sat on the title screen just to hear the music.

Which game had the best menu or title music for you? Tell us why it stuck with you, and link it if you can.$md$);

select internal.house_thread('Creative Showcase','Share something you made this year',
 'Art, music, wallpapers, websites, code, crafts. Big or small.',
$md$This board is for things people make, so let's start it properly.

Share something you made this year. Drawings, wallpapers, music, a website, a theme, a 3D render, a knitted scarf, a tiny script that saves you five minutes a day. Big or small, finished or not.

Tell us a little about how you made it. Please only post your own work, or credit the people you made it with.$md$);

select internal.house_thread('Random Chat','What are you listening to right now?',
 'Albums, playlists, radio, podcasts, the sound of rain. Anything goes.',
$md$The easiest thread on the forum: what are you listening to right now?

Album, playlist, podcast, radio, a video game soundtrack, a rain sound loop. Anything goes. Add a link if you want others to try it.

(If you have nothing on, Lagoon Radio in the sidebar is one press away.)$md$);

select internal.house_thread('Random Chat','What small thing made your week better?',
 'Good news, tiny wins and nice moments. Small is the whole point.',
$md$Let's keep one thread on the forum for good things.

What small thing made your week better? A good cup of coffee, a bug finally fixed, a walk in the rain, an old song you found again, a cat that sat on your keyboard at exactly the right moment.

Small is the whole point. Share yours, and feel free to come back every week.$md$);

drop function internal.house_thread(text,text,text,text,boolean);
