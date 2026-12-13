import React from 'react'
import { Panel, Person, useApp, when, Name } from './ui'
import { Shoutbox } from '../pages/Community'
import { Radio } from './Radio'
import { Art } from '../assets/svg/Art'
export function Stats() {
  const { widgets: w } = useApp()
  return w ? (
    <div className="stats">
      {Object.entries(w.stats).map(([key, n]) => (
        <span key={key}>
          <b>{n}</b> {key}
        </span>
      ))}
    </div>
  ) : null
}
export function Left() {
  const { categories, widgets: w, me } = useApp()
  return (
    <aside className="left">
      <Panel title="Navigator" icon="globe">
        <div className="links">
          <a href="#latest">Latest discussions</a>
          {me && (
            <>
              <a href="#unread">Unread threads</a>
              <a href="#saved">Bookmarks</a>
            </>
          )}
          {categories?.map((c) => (
            <details key={c.id}>
              <summary>
                <Art name={c.icon} size={22} /> {c.name}
              </summary>
              {c.boards.map((b) => (
                <a key={b.id} href={'#board/' + b.id}>
                  {b.name}
                </a>
              ))}
            </details>
          ))}
        </div>
      </Panel>
      <Panel title="Online now" icon="buddy" dismiss>
        {w && (
          <details className="contacts" open>
            <summary>Online ({w.online.length})</summary>
            {w.online.map((u) => (
              <div key={u.id} className="contact">
                <Person user={u} />
                {u.status !== 'Online' && <small>({u.status})</small>}
              </div>
            ))}
            {!w.online.length && <p>No members online.</p>}
          </details>
        )}
      </Panel>
      <Panel title="Statistics" icon="drop" dismiss>
        <Stats />
      </Panel>
    </aside>
  )
}
export function Right() {
  const { widgets: w } = useApp()
  return (
    <aside className="right">
      <Radio />
      <Shoutbox />
      {w && (
        <>
          {[
            ['Latest discussions', w.latest, 'chat'],
            ['Announcements', w.news, 'star'],
            ['Top contributors', w.top, 'buddy'],
            ['Recent activity', w.activity, 'drop'],
          ].map(([title, rows, icon]) => (
            <Panel key={title} title={title} icon={icon} dismiss>
              {rows.length
                ? rows.map((r) => (
                    <div key={r.id} className="notice">
                      {r.username && r.rank ? (
                        <>
                          <Person user={r} /> · {r.posts} posts
                        </>
                      ) : (
                        <>
                          <a href={'#' + ('member' in r ? 'post/' : 'thread/') + r.id}>{r.title}</a>
                          <small>
                            <Name
                              name={r.member?.username || r.username}
                              role={r.member?.role || r.author_role}
                            />{' '}
                            · {when(r.last_post_at || r.created_at)}
                          </small>
                        </>
                      )}
                    </div>
                  ))
                : 'Nothing posted yet.'}
            </Panel>
          ))}
        </>
      )}
    </aside>
  )
}
