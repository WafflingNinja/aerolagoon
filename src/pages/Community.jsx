import { to, go } from '../router'
import React, { useState } from 'react'
import { Bell } from 'lucide-react'
import {
  Action,
  Form,
  Panel,
  Pages,
  Person,
  useData,
  useApp,
  Feedback,
  Empty,
  when,
  Name,
} from '../components/ui'
import { notices, unread, shouts, mail, send, mark } from '../api/community'
import { rpc } from '../api/forum'
import { Rich } from '../components/Retro'
export function Shoutbox() {
  const { me, events } = useApp(),
    [page, set] = useState(1),
    state = useData(() => shouts(page), [events.shouts, page]),
    items = state.data
  return (
    <Panel title="Live shoutbox" className="shouts" dismiss>
      <div role="log" aria-label="Community shouts">
        {!items ? (
          <Feedback state={state} />
        ) : items.length ? (
          items
            .slice(0, 6)
            .reverse()
            .map((s) => (
              <div key={s.id} className="shout">
                <div className="row">
                  <Person user={s.member} />
                  <small>
                    {new Date(s.created_at).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </small>
                </div>
                <Rich text={s.body} />
                {staff(me) && <Mod action="remove shout" id={s.id} />}
              </div>
            ))
        ) : (
          <Empty>No shouts yet. Say the first hello!</Empty>
        )}
      </div>
      <div className="row">
        {page > 1 && <button onClick={() => set(page - 1)}>Newer</button>}
        {items?.length > 6 && <button onClick={() => set(page + 1)}>Older</button>}
      </div>
      {me ? (
        <Form
          label="Send"
          className="shout-form"
          submit={(v) => rpc('shout', v)}
          after={(f) => {
            f.reset()
            set(1)
          }}
        >
          <input
            aria-label="New shout"
            placeholder="Say hello…"
            name="content"
            maxLength={280}
            required
          />
        </Form>
      ) : (
        <p className="join">
          <a href={to('register')}>Join</a> or <a href={to('login')}>log in</a> to chat
        </p>
      )}
    </Panel>
  )
}
function Alerts({ compact = false }) {
  const { route, events } = useApp(),
    page = compact ? 1 : route.page,
    state = useData(() => notices(page), [events.notifications, page]),
    list = state.data
  if (!list) return <Feedback state={state} />
  return (
    <>
      {list.length ? (
        <Action className="gel" run={() => mark('notify')}>
          Mark all read
        </Action>
      ) : (
        <Empty>No notifications yet.</Empty>
      )}
      {list.slice(0, compact ? 4 : 15).map((n) => (
        <div className="notice" key={n.id}>
          {!n.read_at && (
            <Action aria-label="Mark read" run={() => mark('notify', n.id)}>
              🔵
            </Action>
          )}
          <a
            href={to('#' + n.target)}
            onClick={(e) => {
              const details = e.currentTarget.closest('details')
              if (details) details.open = false
              mark('notify', n.id).catch(() => {})
            }}
          >
            <Name name={n.profiles?.username} role={n.profiles?.role} /> {n.label}
          </a>
          <small>{when(n.created_at)}</small>
        </div>
      ))}
      {compact ? (
        <a href={to('notifications')}>All notifications</a>
      ) : (
        <Pages page={page} more={list.length > 15} base="notifications/all" />
      )}
    </>
  )
}
export function BellMenu() {
  const { events } = useApp(),
    count = useData(unread, [events.notifications]),
    [open, set] = useState(false)
  return (
    <details onToggle={(e) => set(e.currentTarget.open)}>
      <summary aria-label={`Notifications: ${count.data || 0} unread`}>
        <Bell size={20} />
        {count.data > 0 && <b className="badge">{count.data}</b>}
      </summary>
      {open && (
        <div className="dropdown">
          <Alerts compact />
        </div>
      )}
    </details>
  )
}
function Compose({ partner }) {
  return (
    <Form label="Send message" submit={send} after={(f) => f.reset()}>
      <label>
        To
        <input
          name="username"
          required
          defaultValue={partner}
          readOnly={!!partner}
          maxLength={24}
        />
      </label>
      <label>
        Message
        <textarea name="content" maxLength={4000} required />
      </label>
    </Form>
  )
}
function Mail() {
  const {
      me,
      route: { id, page },
      events,
    } = useApp(),
    state = useData(() => mail(id, page, me.id), [id, page, events.messages]),
    data = state.data
  if (!data) return <Feedback state={state} />
  const list = Array.isArray(data),
    rows = list ? data : data.messages
  if (!list && !data.room) return <Empty>This conversation is not in your inbox.</Empty>
  return (
    <>
      {!list && (
        <div className="row">
          <Person user={data.room.partner} />
          <Action
            className="gel"
            run={async () => {
              if (confirm('Remove this conversation from your inbox?')) {
                await mark('hide', id)
                go('messages')
              }
            }}
          >
            Delete for me
          </Action>
        </div>
      )}
      {!rows.length && (
        <Empty>
          No messages here. <a href={to('compose')}>Write one</a>
        </Empty>
      )}
      {list ? (
        rows.slice(0, 15).map((m) => (
          <div key={m.id} className="notice">
            {m.partner && <Person user={m.partner} />} {m.unread > 0 && <b>{m.unread} unread </b>}
            <a href={to('#messages/' + (m.conversation_id || m.id))}>{m.body.slice(0, 110)}</a>
            <small>{when(m.created_at)}</small>
          </div>
        ))
      ) : (
        <div role="log">
          {rows
            .slice(0, 15)
            .reverse()
            .map((m) => (
              <div key={m.id} className={'message ' + (m.sender === me.id ? 'outgoing' : '')}>
                <Rich text={m.body} />
                <small>
                  {when(m.created_at)} {m.sender === me.id && (m.read_at ? ' · Read' : ' · Sent')}
                </small>
              </div>
            ))}
        </div>
      )}
      <Pages page={page} more={rows.length > 15} base={'messages/' + (id || 'inbox')} />
      {!list && data.room.partner && <Compose partner={data.room.partner.username} />}
    </>
  )
}
export function Community() {
  const {
    route: { name, id },
  } = useApp()
  return name === 'notifications' ? (
    <Panel title="Notifications" icon="star">
      <Alerts />
    </Panel>
  ) : (
    <Panel title="Lagoon Messenger" icon="buddy">
      <div className="row">
        <a href={to('messages')}>Inbox</a>
        <a href={to('messages/sent')}>Sent messages</a>
        <a href={to('compose')} className="gel">
          New message
        </a>
      </div>
      {name === 'compose' ? <Compose partner={id} /> : <Mail />}
    </Panel>
  )
}
import { Mod, staff } from '../components/Moderation'
