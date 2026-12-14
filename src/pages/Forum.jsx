import { to, go } from '../router'
import React, { useEffect, useState } from 'react'
import { discussions, thread, rpc } from '../api/forum'
import {
  Panel,
  Empty,
  Pages,
  Person,
  useApp,
  useData,
  Feedback,
  when,
  Action,
  Name,
  systemAccount,
} from '../components/ui'
import { Editor, Body } from '../components/Editor'
import { Art } from '../assets/svg/Art'
import { Pin, Lock } from 'lucide-react'
function Tag({ t, action, children }) {
  return (
    <Action className="gel white" run={() => rpc('tag_thread', { tid: t.id, action })}>
      {children}
    </Action>
  )
}
// Empty lists say what belongs there and how to add the first one.
function BoardEmpty({ name, board, me, start }) {
  if (name === 'saved')
    return <Empty>No bookmarks yet. Press Bookmark on any thread to keep it here.</Empty>
  if (name === 'following')
    return (
      <Empty>
        You are not following any threads. Press Follow on a thread to hear about new replies.
      </Empty>
    )
  if (name === 'unread') return <Empty>You are all caught up. Nothing unread right now.</Empty>
  if (!board)
    return (
      <Empty>
        No threads yet. <a href={to('forums')}>Pick a board and start the first one</a>
      </Empty>
    )
  if (board.staff_only)
    return <Empty>No announcements yet. News from the team will appear here.</Empty>
  return (
    <Empty>
      No threads yet. Start the first one!
      <br />
      {me ? (
        <button className="gel lime" onClick={start}>
          + Start a thread
        </button>
      ) : (
        <a className="gel lime" href={to('register')}>
          Join to start it
        </a>
      )}
    </Empty>
  )
}
export function Board() {
  const {
      me,
      route: { id, name, page },
      categories,
    } = useApp(),
    board = categories.flatMap((c) => c.boards).find((b) => b.id === Number(id)),
    state = useData(() => discussions(name, id, page)),
    [newTopic, set] = useState(false)
  const title =
    {
      saved: 'Bookmarks',
      following: 'Following',
      unread: 'Unread discussions',
      latest: 'Latest discussions',
    }[name] || board?.name
  if (!title) return <Empty>Board not found.</Empty>
  return (
    <Panel title={title} icon={board?.icon}>
      <div className="row">
        <a href={to('forums')}>‹ Forums</a>
        {board && (
          <>
            <span className="spacer" />
            {!me ? (
              <span>
                <a href={to('register')}>Join</a> or <a href={to('login')}>log in</a> to post
              </span>
            ) : board.staff_only && me.role === 'member' ? (
              'Staff announcements'
            ) : (
              <button className="gel lime" onClick={() => set(!newTopic)}>
                {newTopic ? 'Cancel' : '+ New thread'}
              </button>
            )}
          </>
        )}
      </div>
      {newTopic && (
        <Editor
          discussion={{}}
          label="Create thread"
          submit={async (data) => {
            const tid = await rpc('new_thread', { ...data, board: id })
            go('thread/' + tid)
          }}
        />
      )}
      {!state.data ? (
        <Feedback state={state} />
      ) : !state.data.length ? (
        <BoardEmpty
          name={name}
          board={board}
          me={me}
          start={() => {
            set(true)
            scrollTo({ top: 0, behavior: 'smooth' })
          }}
        />
      ) : (
        state.data.slice(0, 15).map((t) => (
          <div className="board" key={t.id}>
            <div className="subject">
              {t.pinned && <Pin size={15} />}
              {t.locked && <Lock size={15} />}
              {t.unread && <strong className="badge">Unread</strong>}
              {Date.now() - new Date(t.created_at) < 864e5 && (
                <span className="burst" title="Started in the last 24 hours">
                  NEW!
                </span>
              )}{' '}
              <a href={to('#thread/' + t.id)}>{t.title}</a>
              <small>
                <Name name={t.username} role={t.author_role} /> · {when(t.last_post_at)} · {t.board}
              </small>
              <p>{t.description}</p>
            </div>
            <small>
              {t.replies} replies
              <br />
              {t.views} views
            </small>
            {t.unread && (
              <Tag t={t} action="read">
                Mark read
              </Tag>
            )}
          </div>
        ))
      )}
      <Pages base={`${name}/${id || 'all'}`} page={page} more={state.data?.length > 15} />
    </Panel>
  )
}
function Post({ p, t, quote }) {
  const { me } = useApp(),
    [editing, set] = useState(false)
  return (
    <article id={'entry' + p.id}>
      <div className="row">
        <Person user={p.member} />
        {p.member && !systemAccount(p.member.role) && (
          <span className="badge">{p.member.rank}</span>
        )}
        <span className="spacer" />
        <Report kind="post" id={p.id} />
        {!p.op && staff(me) && <Mod action="delete post" id={p.id} />}
        <a href={to('#post/' + p.id)}>
          <small>
            {when(p.created_at)}
            {p.edited_at ? ' · edited' : ''}
          </small>
        </a>
      </div>
      {p.quoted && (
        <blockquote>
          <b>{p.quoted.author || 'Deleted member'}</b>
          <p>{p.quoted.body}</p>
        </blockquote>
      )}
      {editing ? (
        <Editor
          initial={p.body}
          discussion={p.op ? t : null}
          label="Save changes"
          submit={async (data) => {
            await rpc('change_post', { ...data, pid: p.id })
            set(false)
          }}
        />
      ) : (
        <Body text={p.body} />
      )}
      {p.member?.signature && <small className="signature">{p.member.signature}</small>}
      <div className="row tools">
        {['bubble', 'star', 'heart', 'clover'].map((kind) =>
          me ? (
            <Action
              key={kind}
              aria-label={kind}
              aria-pressed={p.mine === kind}
              run={() =>
                rpc('react', {
                  pid: p.id,
                  choice: p.mine === kind ? null : kind,
                })
              }
            >
              <Art name={kind} size={22} /> {p.counts?.[kind] || 0}
            </Action>
          ) : p.counts?.[kind] ? (
            <span key={kind}>
              <Art name={kind} size={22} />
              {p.counts[kind]}
            </span>
          ) : null,
        )}
        <span className="spacer" />
        {me && !t.locked && (
          <>
            <button onClick={() => quote(p)}>Quote</button>
            {me.id === p.author && (
              <>
                <button onClick={() => set(!editing)}>{editing ? 'Cancel' : 'Edit'}</button>
                <Action
                  run={async () => {
                    if (confirm(`Delete this ${p.op ? 'whole thread' : 'post'}?`)) {
                      await rpc('change_post', { pid: p.id })
                      if (p.op) go('board/' + t.board_id)
                      else if (location.pathname === to('#post/' + p.id)) go('thread/' + t.id)
                    }
                  }}
                >
                  Delete
                </Action>
              </>
            )}
          </>
        )}
      </div>
    </article>
  )
}
export function Thread() {
  const {
      me,
      route: { name, id },
    } = useApp(),
    route = useApp().route,
    [quote, set] = useState(null),
    events = useApp().events,
    state = useData(() => thread(id, route.page, name === 'post', me), [me?.id, events.reactions])
  useEffect(() => {
    if (state.data && name === 'post') document.getElementById('entry' + id)?.scrollIntoView()
  }, [!!state.data])
  const title = state.data?.discussion?.title
  useEffect(() => {
    if (title) document.title = `${title} • AeroLagoon`
  }, [title])
  if (!state.data)
    return state.loading || state.error ? (
      <Feedback state={state} />
    ) : (
      <Empty>
        This discussion is unavailable. <a href={to('forums')}>Back to forums</a>
      </Empty>
    )
  const { discussion: t, posts, page } = state.data
  return (
    <Panel title={t.title}>
      <div className="row">
        <a href={to('#board/' + t.board_id)}>‹ {t.board}</a>
        <small>
          {t.views} {t.views === 1 ? 'view' : 'views'} · {t.replies}{' '}
          {t.replies === 1 ? 'reply' : 'replies'}
        </small>
        <span className="spacer" />
        {me && (
          <>
            <Tag t={t} action={t.saved ? 'unsave' : 'save'}>
              {t.saved ? 'Remove bookmark' : 'Bookmark'}
            </Tag>
            <Tag t={t} action={t.following ? 'unfollow' : 'follow'}>
              {t.following ? 'Unfollow' : 'Follow'}
            </Tag>
          </>
        )}
      </div>
      <ThreadTools t={t} />
      <p>{t.description}</p>
      {posts.slice(0, 10).map((p) => (
        <Post
          key={p.id}
          p={p}
          t={t}
          quote={(p) => {
            set(p)
            document.querySelector('#reply textarea')?.focus()
          }}
        />
      ))}
      <Pages page={page} more={posts.length > 10} base={'thread/' + t.id} />
      {t.locked ? (
        'This discussion is locked.'
      ) : me ? (
        <div id="reply">
          <h3>Reply</h3>
          {quote && <button onClick={() => set(null)}>Remove quote</button>}
          <Editor
            quote={quote}
            label="Post reply"
            submit={async (data) => {
              const pid = await rpc('reply', {
                ...data,
                tid: t.id,
                quoted: quote?.id,
              })
              set(null)
              go('post/' + pid)
            }}
          />
        </div>
      ) : (
        <p>
          <a className="gel lime" href={to('register')}>
            Join to reply
          </a>{' '}
          Already a member? <a href={to('login')}>Log in</a>
        </p>
      )}
    </Panel>
  )
}
function Highlight({ text, term }) {
  return String(text)
    .split(new RegExp(`(${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'ig'))
    .map((s, i) => (i % 2 ? <mark key={i}>{s}</mark> : s))
}
export function Search() {
  const {
      route: { id, page },
    } = useApp(),
    params = new URLSearchParams(id),
    term = params.get('q') || '',
    ordering = params.get('order') || 'relevance'
  const state = useData(() =>
    term ? rpc('search_forum', { term, ordering, pg: page }) : Promise.resolve([]),
  )
  return (
    <Panel title="Search the lagoon" icon="globe">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          go('search/' + new URLSearchParams(new FormData(e.currentTarget)))
        }}
      >
        <label>
          Titles, posts and usernames
          <input name="q" maxLength={100} defaultValue={term} required />
        </label>
        <label>
          Sort by
          <select name="order" defaultValue={ordering}>
            {['relevance', 'latest', 'replies', 'views'].map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </label>
        <button className="gel">Search</button>
      </form>
      {term &&
        (!state.data ? (
          <Feedback state={state} />
        ) : !state.data.length ? (
          <Empty>No matches. Try a different word.</Empty>
        ) : (
          state.data.slice(0, 15).map((h) => (
            <article key={h.target}>
              <a href={to('#' + h.target)}>
                <Highlight text={h.label} term={term} />
              </a>
              <p>
                <Highlight text={h.snippet} term={term} />
              </p>
            </article>
          ))
        ))}
      <Pages page={page} base={'search/' + id} more={state.data?.length > 15} />
    </Panel>
  )
}
import { ThreadTools, Report, Mod, staff } from '../components/Moderation'
