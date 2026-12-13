# House account and bots

AeroLagoon never invents members. Accounts that are not ordinary people say so with a badge next to their name everywhere it appears.

| Account | Role and badge | What it does |
|---|---|---|
| AeroLagoon | `staff`, Staff | The site team's own account. Wrote the starter threads and the pinned guide. |
| LagoonBot | `bot`, Bot | Says hello once to each new member. |
| BubbleBot | `bot`, Bot | Posts one discussion question a day. |
| TideBot | `bot`, Bot | Posts the week's busiest threads on Sundays. |

None of them can sign in: they have no email address and no password. Nobody can send them private messages, and they receive no notifications. Their profiles explain what they are, and they never appear online or in the member total, top contributors or newest members.

## How the bots run

The bots are Postgres functions in the `internal` schema, scheduled with pg_cron (`supabase/migrations/20261213000400_bots.sql`). They run inside the database, so no API key is involved and the `service_role` key is not used by them at all. Times are UTC.

| Job | Schedule | Behaviour |
|---|---|---|
| `lagoon-welcome-bot` | every 10 minutes | Replies once in a member's first thread, preferring an Introductions thread. If a member's first posts are replies to other people, it sends them a private notification instead of posting in someone else's discussion. |
| `lagoon-question-bot` | daily, 15:17 | Posts the next unused prompt from `internal.bot_prompts` (64 prompts, rotating through eight boards) as "Question of the day". If none of its last three questions has a reply from a member, it waits until a week after the last one. |
| `lagoon-digest-bot` | Sundays, 16:43 | Lists up to five threads with the most member replies in the last seven days, in Announcements. With fewer than three such threads it skips the week. Replies by the house account and bots never count. |

## Limits

A trigger on `posts` (`internal.bot_guard`) refuses any post by a bot that is over its allowance, switched off or banned, whatever the job code does:

| Bot | Per hour | Per day |
|---|---|---|
| LagoonBot | 10 | 40 |
| BubbleBot | 1 | 2 |
| TideBot | 1 | 1 |

The jobs are also idempotent: a second run in the same day (question) or week (digest) does nothing, and the welcome job handles at most five members per run.

## Controls

Run these in the Supabase SQL editor.

    -- Switch a bot off or on again
    update internal.bots set enabled = false where job = 'question';
    -- Change its limits (per_hour 1-20, per_day 1-60)
    update internal.bots set per_hour = 5, per_day = 20 where job = 'welcome';
    -- Add a question prompt
    insert into internal.bot_prompts(id, board, title, body)
      values (65, 'Random Chat', 'Your question?', 'A sentence or two of context.');
    -- See the schedules and recent runs
    select * from cron.job;
    select * from cron.job_run_details order by start_time desc limit 20;

An administrator can also ban a bot from its profile page, which stops it in the same way. `public.run_bot('welcome' | 'question' | 'digest')` runs a job on demand; only the service role may call it, and the tests use it.

Usernames that contain "AeroLagoon" or "LagoonTeam", or end in "bot", are reserved, so no member can pass as the team or as a bot. Signed-in requests cannot move an account into or out of the `staff` and `bot` roles.
