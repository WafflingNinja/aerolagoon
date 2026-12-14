import React, { useRef, useState } from 'react'
import { useApp, Action, Form, systemAccount } from './ui'
import { rpc } from '../api/forum'
import { moderate } from '../api/admin'
import { BAN_LENGTHS, banEnd } from '../lib/bans'
export const staff = (u) => ['admin', 'moderator'].includes(u?.role)
export function Dialog({ title, children }) {
  const ref = useRef()
  return (
    <>
      <button className="gel white" onClick={() => ref.current.showModal()}>
        {title}
      </button>
      <dialog ref={ref} aria-label={title}>
        <div className="row">
          <h3>{title}</h3>
          <span className="spacer" />
          <button aria-label="Close dialog" className="gel" onClick={() => ref.current.close()}>
            ×
          </button>
        </div>
        {children(() => ref.current.close())}
      </dialog>
    </>
  )
}
export function Report({ kind, id }) {
  const { me } = useApp()
  return me ? (
    <Dialog title={'Report ' + kind}>
      {(close) => (
        <Form
          submit={(v) => rpc('report', { ...v, kind, target: String(id) })}
          after={(f) => {
            f.reset()
            close()
          }}
          label="Submit report"
        >
          <label>
            What should the moderators review?
            <textarea name="reason" required maxLength={500} />
          </label>
        </Form>
      )}
    </Dialog>
  ) : null
}
export function Mod({ action, id }) {
  return (
    <Action
      className="gel white"
      run={() => {
        if (confirm(`Confirm: ${action}?`)) return moderate(action, id)
      }}
    >
      {action}
    </Action>
  )
}
export function ThreadTools({ t }) {
  const { me, categories } = useApp()
  return (
    <div className="row">
      <Report kind="thread" id={t.id} />
      {staff(me) && (
        <Dialog title="Moderate thread">
          {(close) => (
            <>
              <div className="row">
                {[t.locked ? 'unlock' : 'lock', t.pinned ? 'unpin' : 'pin', 'delete thread'].map(
                  (a) => (
                    <Mod key={a} action={a} id={t.id} />
                  ),
                )}
              </div>
              <Form
                label="Move thread"
                submit={({ board }) => moderate('move', t.id, board)}
                after={close}
              >
                <label>
                  Destination
                  <select name="board" defaultValue={t.board_id}>
                    {categories
                      .flatMap((c) => c.boards)
                      .map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                  </select>
                </label>
              </Form>
            </>
          )}
        </Dialog>
      )}
    </div>
  )
}
function BanForm({ u, close }) {
  const [length, choose] = useState('86400')
  return (
    <Form
      submit={({ reason, custom }) => moderate('ban', u.id, reason, banEnd(length, custom))}
      after={close}
      label="Ban"
    >
      <label>
        Message to {u.username}
        <textarea
          required
          name="reason"
          maxLength={500}
          placeholder="They see this message while the ban lasts."
        />
      </label>
      <label>
        Length
        <select name="length" value={length} onChange={(e) => choose(e.target.value)}>
          {BAN_LENGTHS.map(([value, text]) => (
            <option key={value} value={value}>
              {text}
            </option>
          ))}
        </select>
      </label>
      {length === 'custom' && (
        <label>
          Ends
          <input required type="datetime-local" name="custom" />
        </label>
      )}
    </Form>
  )
}
export function MemberTools({ u }) {
  const { me } = useApp()
  if (!me || me.id === u.id) return null
  return (
    <div className="row">
      <Report kind="member" id={u.id} />
      {staff(me) && u.role !== 'admin' && (me.role === 'admin' || u.role === 'member') && (
        <>
          <Dialog title="Ban member">{(close) => <BanForm u={u} close={close} />}</Dialog>
          {me.role === 'admin' && !systemAccount(u.role) && (
            <>
              <Mod action={u.role === 'member' ? 'promote' : 'demote'} id={u.id} />
              <Mod action="reset profile" id={u.id} />
            </>
          )}
        </>
      )}
    </div>
  )
}
