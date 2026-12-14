import React, { useState, useEffect, useContext, createContext } from 'react'
import { Minus, Square, X, Copy } from 'lucide-react'
import { Art } from '../assets/svg/Art'
import { to } from '../router'
export const AppContext = createContext(null)
export const useApp = () => useContext(AppContext)
export const when = (value) =>
  new Date(value).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hourCycle: 'h23',
  })
export function Action({ run, children, ...props }) {
  const { refresh } = useApp(),
    [busy, set] = useState(false),
    [error, show] = useState('')
  return (
    <>
      <button
        type="button"
        {...props}
        disabled={busy}
        onClick={async () => {
          set(true)
          show('')
          try {
            await run()
            refresh()
          } catch (e) {
            show(e.code === 'P0001' ? e.message : 'Action failed. Check your access and try again.')
          } finally {
            set(false)
          }
        }}
      >
        {children}
      </button>
      {error && <span role="alert">{error}</span>}
    </>
  )
}
export function useData(load, deps = []) {
  const { revision } = useApp()
  const [state, set] = useState({ loading: true })
  useEffect(() => {
    let active = true
    load()
      .then((data) => active && set({ data }))
      .catch((error) => active && set({ error }))
    return () => {
      active = false
    }
  }, [...deps, revision])
  return state
}
export function Panel({ title, icon = 'chat', children, dismiss = false, extra, className = '' }) {
  const [mode, set] = useState('')
  const full = mode === 'full'
  const mini = mode === 'mini'
  if (mode === 'closed')
    return (
      <button className="reopen" onClick={() => set('')}>
        Show {title}
      </button>
    )
  return (
    <section
      className={`panel ${className} ${mode}`}
      onKeyDown={(e) => {
        if (e.key === 'Escape') set('')
      }}
    >
      <div className="bar">
        <Art name={icon} size={26} />
        <h2>{title}</h2>
        {extra}
        <button
          aria-label={`${mini ? 'Expand' : 'Minimize'} ${title}`}
          aria-expanded={!mini}
          onClick={() => set(mini ? '' : 'mini')}
        >
          <Minus />
        </button>
        <button
          className="maximize"
          aria-label={`${full ? 'Restore' : 'Maximize'} ${title}`}
          onClick={() => set(full ? '' : 'full')}
        >
          {full ? <Copy /> : <Square />}
        </button>
        {dismiss && (
          <button aria-label={`Close ${title}`} className="close" onClick={() => set('closed')}>
            <X />
          </button>
        )}
      </div>
      <div className="inside" hidden={mini}>
        {children}
      </div>
    </section>
  )
}
export function Empty({ children }) {
  return (
    <div className="empty">
      <Art name="sad" size={54} />
      <div>{children}</div>
    </div>
  )
}
export function Feedback({ state }) {
  return state.error ? (
    <Empty>
      Could not load this section. <button onClick={() => location.reload()}>Retry</button>
    </Empty>
  ) : (
    <p role="status">Loading…</p>
  )
}
export function Button({ children, color = '', ...props }) {
  return (
    <button className={'gel ' + color} {...props}>
      {children}
    </button>
  )
}
// Roles shown next to a name. Staff is the official house account; Bot accounts are automated.
const ROLES = {
  admin: ['Admin', 'Site administrator'],
  moderator: ['Moderator', 'Community moderator'],
  staff: ['Staff', 'Official account of the AeroLagoon team'],
  bot: ['Bot', 'Automated account, not a person'],
}
export const systemAccount = (role) => role === 'staff' || role === 'bot'
export function RoleBadge({ role }) {
  const [label, help] = ROLES[role] || []
  return label ? (
    <small className={'role ' + role} title={help}>
      {label}
    </small>
  ) : null
}
// A name without a full member record, for lists and notices.
export function Name({ name, role }) {
  return (
    <>
      {name || 'Deleted member'}
      {name && (
        <>
          {' '}
          <RoleBadge role={role} />
        </>
      )}
    </>
  )
}
export function Person({ user, large = false }) {
  return user ? (
    <a className="person" href={to('#member/' + user.id)}>
      <span className="portrait">
        <Art name={user.avatar} size={large ? 68 : 28} />
        <i aria-label={user.status} title={user.status} className={'dot ' + user.status} />
      </span>
      {user.username}
      <RoleBadge role={user.role} />
      {user.demo && <small>Demo</small>}
    </a>
  ) : (
    <span>Deleted member</span>
  )
}
export function Pages({ page, more, base }) {
  return (
    <div className="row pages">
      {page > 1 && <a href={to(`${base}/${page - 1}`)}>‹ Previous</a>}
      {(more || page > 1) && `Page ${page}`}
      {more && <a href={to(`${base}/${page + 1}`)}>Next ›</a>}
    </div>
  )
}
export function Form({ submit, children, label = 'Save', after, className = '' }) {
  const { refresh } = useApp(),
    [busy, set] = useState(false),
    [error, show] = useState(''),
    [notice, tell] = useState('')
  return (
    <form
      className={className}
      onSubmit={async (e) => {
        e.preventDefault()
        if (busy) return
        const form = e.currentTarget
        set(true)
        show('')
        tell('')
        try {
          const msg = await submit(Object.fromEntries(new FormData(form)), form)
          if (msg?.notice) {
            tell(msg.notice)
            form.reset()
          } else if (msg) show(msg)
          else {
            after?.(form)
            refresh()
          }
        } catch (err) {
          show(
            err instanceof Error && !err.code
              ? err.message
              : err.code === 'P0001'
                ? err.message
                : err.code === '23514'
                  ? 'That text is blank or too long. Check what you wrote and try again.'
                  : 'Unable to save. Check your permissions and input.',
          )
        } finally {
          set(false)
        }
      }}
    >
      {children}
      {error && <p role="alert">{error}</p>}
      {notice && (
        <p role="status" className="success">
          {notice}
        </p>
      )}
      <Button disabled={busy} color="lime">
        {busy ? 'Working…' : label}
      </Button>
    </form>
  )
}
