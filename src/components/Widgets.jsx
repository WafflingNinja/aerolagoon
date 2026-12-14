import React from 'react'
import { Panel, Person, useApp, when, Name } from './ui'
import { Shoutbox } from '../pages/Community'
import { Radio } from './Radio'
import { Art } from '../assets/svg/Art'
import { enough, shownStats } from '../lib/activity'
import { to } from '../router'
import { DONATE, BITCOIN } from '../lib/donate'
// Optional and low-key: last in the sidebar, can be closed, and donating unlocks nothing.
// The footer link scrolls here when there is no donation page to open.
function Support() {
  const [copied, setCopied] = React.useState(false)
  if (!DONATE && !BITCOIN) return null
  async function copy() {
    try {
      await navigator.clipboard.writeText(BITCOIN)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }
  return (
    <div id="support">
      <Panel title="Support the lagoon" icon="heart" dismiss>
        <p className="notice">
          AeroLagoon has no ads and no tracking. If you enjoy it, you can chip in toward running it.
          Completely optional: donors get no perks, and nothing changes for anyone who does not.
        </p>
        {DONATE && (
          <a
            className="gel lime donate"
            href={DONATE.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            Donate on {DONATE.host}
          </a>
        )}
        {BITCOIN && (
          <div className="bitcoin">
            <small>Bitcoin address</small>
            <code>{BITCOIN}</code>
            <div className="row">
              <button className="gel" onClick={copy}>
                {copied ? 'Copied' : 'Copy address'}
              </button>
              <a className="gel" href={'bitcoin:' + BITCOIN}>
                Open in wallet
              </a>
            </div>
            <small role="status">
              {copied && 'Check the address in your wallet before you send.'} Bitcoin payments are
              public and cannot be reversed.
            </small>
          </div>
        )}
      </Panel>
    </div>
  )
}
// Real totals only. A number too small to be worth showing is left out, not rounded up.
export function Stats() {
  const { widgets: w } = useApp(),
    shown = shownStats(w?.stats)
  return shown.length ? (
    <div className="stats">
      {shown.map(([key, n]) => (
        <span key={key}>
          <b>{n}</b> {key}
        </span>
      ))}
    </div>
  ) : null
}
const joined = (value) => {
  const days = Math.floor((Date.now() - new Date(value)) / 864e5)
  return days < 1 ? 'joined today' : days === 1 ? 'joined yesterday' : `joined ${days} days ago`
}
export function Left() {
  const { categories, widgets: w, me } = useApp()
  return (
    <aside className="left">
      <Panel title="Navigator" icon="globe">
        <div className="links">
          <a href={to('latest')}>Latest discussions</a>
          {me && (
            <>
              <a href={to('unread')}>Unread threads</a>
              <a href={to('saved')}>Bookmarks</a>
            </>
          )}
          {categories?.map((c) => (
            <details key={c.id}>
              <summary>
                <Art name={c.icon} size={22} /> {c.name}
              </summary>
              {c.boards.map((b) => (
                <a key={b.id} href={to('#board/' + b.id)}>
                  {b.name}
                </a>
              ))}
            </details>
          ))}
        </div>
      </Panel>
      {w && enough('buddies', w.online.length) && (
        <Panel title="Online now" icon="buddy" dismiss>
          <details className="contacts" open>
            <summary>Online ({w.online.length})</summary>
            {w.online.map((u) => (
              <div key={u.id} className="contact">
                <Person user={u} />
                {u.status !== 'Online' && <small>({u.status})</small>}
              </div>
            ))}
          </details>
        </Panel>
      )}
      {w && enough('newest', w.stats.members) && w.newest.length > 0 && (
        <Panel title="Newest members" icon="star" dismiss>
          {w.newest.map((u) => (
            <div key={u.id} className="notice">
              <Person user={u} />
              <small>{joined(u.created_at)}</small>
            </div>
          ))}
        </Panel>
      )}
      {shownStats(w?.stats).length > 0 && (
        <Panel title="Statistics" icon="drop" dismiss>
          <Stats />
        </Panel>
      )}
    </aside>
  )
}
function Topic({ r, detail }) {
  return (
    <div className="notice">
      <a href={to('#' + ('member' in r ? 'post/' : 'thread/') + r.id)}>{r.title}</a>
      <small>
        {detail || (
          <>
            <Name name={r.member?.username || r.username} role={r.member?.role || r.author_role} />{' '}
            · {when(r.last_post_at || r.created_at)}
          </>
        )}
      </small>
    </div>
  )
}
export function Right() {
  const { widgets: w } = useApp()
  if (!w)
    return (
      <aside className="right">
        <Radio />
        <Shoutbox />
        <Support />
      </aside>
    )
  return (
    <aside className="right">
      <Radio />
      <Shoutbox />
      {w.latest.length > 0 && (
        <Panel title="Latest discussions" icon="chat" dismiss>
          {w.latest.map((r) => (
            <Topic key={r.id} r={r} />
          ))}
        </Panel>
      )}
      {enough('active', w.active.length) && (
        <Panel title="Active this week" icon="drop" dismiss>
          {w.active.map((r) => (
            <Topic
              key={r.id}
              r={r}
              detail={`${r.posts} ${r.posts === 1 ? 'post' : 'posts'} from ${r.people} ${
                r.people === 1 ? 'member' : 'members'
              } this week`}
            />
          ))}
        </Panel>
      )}
      {w.news.length > 0 && (
        <Panel title="Announcements" icon="star" dismiss>
          {w.news.map((r) => (
            <Topic key={r.id} r={r} />
          ))}
        </Panel>
      )}
      {enough('contributors', w.top.length) && (
        <Panel title="Top contributors" icon="buddy" dismiss>
          {w.top.map((r) => (
            <div key={r.id} className="notice">
              <Person user={r} /> · {r.posts} posts
            </div>
          ))}
        </Panel>
      )}
      {w.activity.length > 0 && (
        <Panel title="Recent activity" icon="drop" dismiss>
          {w.activity.map((r) => (
            <Topic key={r.id} r={r} />
          ))}
        </Panel>
      )}
      <Support />
    </aside>
  )
}
