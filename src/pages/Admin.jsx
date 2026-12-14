import React from 'react'
import {
  Panel,
  Form,
  Action,
  useData,
  Feedback,
  when,
  Empty,
  Person,
  Pages,
  useApp,
} from '../components/ui'
import { dashboard, manage, moderate } from '../api/admin'
import { Mod, staff } from '../components/Moderation'
import { Stats } from '../components/Widgets'
import { to } from '../router'
function EditBoard({ board = false, item }) {
  const { categories } = useApp(),
    kind = board ? 'board' : 'category'
  return (
    <details>
      <summary>{item?.name || 'Create ' + kind}</summary>
      <Form
        submit={(fields) =>
          manage(
            (item ? 'edit ' : 'create ') + kind,
            item?.id,
            // An unchecked box is missing from FormData, so send a real true or false.
            board ? { ...fields, staff_only: Boolean(fields.staff_only) } : fields,
          )
        }
        after={(f) => {
          if (!item) f.reset()
        }}
      >
        <label>
          Name
          <input name="name" required maxLength={60} defaultValue={item?.name} />
        </label>
        <label>
          Description
          <input name="description" required maxLength={200} defaultValue={item?.description} />
        </label>
        <label>
          Icon
          <select name="icon" defaultValue={item?.icon}>
            {[
              'chat',
              'globe',
              'fish',
              'dolphin',
              'clover',
              'buddy',
              'star',
              'heart',
              'cd',
              'flag',
              'drop',
            ].map((i) => (
              <option key={i}>{i}</option>
            ))}
          </select>
        </label>
        {board && (
          <>
            <label>
              Category
              <select name="category_id" defaultValue={item?.category_id}>
                {categories.map((c) => (
                  <option value={c.id} key={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <input
                type="checkbox"
                value="true"
                name="staff_only"
                defaultChecked={item?.staff_only}
              />{' '}
              Only staff can start threads
            </label>
          </>
        )}
      </Form>
      {item && (
        <Action
          className="gel orange"
          run={() => {
            if (confirm(`Remove this empty ${kind}?`)) return manage('remove ' + kind, item.id, {})
          }}
        >
          Remove {kind}
        </Action>
      )}
    </details>
  )
}
function Settings() {
  const { categories, widgets } = useApp()
  return (
    <>
      <Form submit={(v) => manage('site', 1, v)}>
        <label>
          Welcome message
          <input name="tagline" required maxLength={180} defaultValue={widgets?.site.tagline} />
        </label>
      </Form>
      <EditBoard />
      <EditBoard board />
      {categories.map((c) => (
        <article key={c.id}>
          <EditBoard item={c} />
          {c.boards.map((b) => (
            <EditBoard key={b.id} item={b} board />
          ))}
        </article>
      ))}
    </>
  )
}
export default function Admin() {
  const {
      me,
      route: { id: tab = 'reports', page },
    } = useApp(),
    state = useData(() => (staff(me) ? dashboard(tab, page) : Promise.resolve(null)), [me?.role]),
    data = state.data
  if (!staff(me)) return <Empty>403 · This page is for staff.</Empty>
  if (!data) return <Feedback state={state} />
  return (
    <Panel title={me.role === 'admin' ? 'Admin dashboard' : 'Moderation desk'} icon="star">
      <Stats />
      <p>
        {data.reports} pending reports · {data.bans} banned accounts
      </p>
      <div className="row">
        {[
          'reports',
          'members',
          'bans',
          'deleted',
          'activity',
          ...(me.role === 'admin' ? ['settings'] : []),
        ].map((key) => (
          <a className="gel" key={key} href={to('#admin/' + key)}>
            {key}
          </a>
        ))}
      </div>
      {tab === 'settings' && me.role === 'admin' ? (
        <Settings />
      ) : !data.rows.length ? (
        <Empty>No entries.</Empty>
      ) : (
        data.rows.slice(0, 15).map((r) => (
          <article key={r.kind + '-' + (r.id || r.user_id)}>
            <small>{when(r.created_at || r.deleted_at)}</small>
            {tab === 'reports' ? (
              <>
                <a href={to(`${r.kind}/${r.target}`)}>Review {r.kind}</a>
                <p>{r.reason}</p>
                <Form submit={(v) => moderate(v.state, r.id, v.notes)}>
                  <label>
                    Internal notes
                    <textarea name="notes" maxLength={1000} defaultValue={r.notes} />
                  </label>
                  <label>
                    Status
                    <select name="state" defaultValue={r.state}>
                      <option>pending</option>
                      <option>resolved</option>
                      <option>dismissed</option>
                    </select>
                  </label>
                </Form>
              </>
            ) : tab === 'members' ? (
              <>
                <Person user={r} /> · {r.role}
              </>
            ) : tab === 'bans' ? (
              <>
                {r.profiles?.username}:{' '}
                {r.expires_at ? 'until ' + new Date(r.expires_at).toLocaleString() : 'permanent'} ·
                “{r.reason}” <Mod action="unban" id={r.user_id} />
              </>
            ) : tab === 'deleted' ? (
              <>
                {r.label} <Mod action={'restore ' + r.kind} id={r.id} />
              </>
            ) : (
              <>
                {r.profiles?.username || 'Deleted member'} · {r.action} · {r.target}
              </>
            )}
          </article>
        ))
      )}
      <Pages page={page} more={data.rows.length > 15} base={'admin/' + tab} />
    </Panel>
  )
}
