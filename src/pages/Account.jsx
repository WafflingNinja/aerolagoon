import React, { useState } from 'react'
import { members, authenticate, saveProfile } from '../api/auth'
import { activity } from '../api/forum'
import { Art } from '../assets/svg/Art'
import {
  useApp,
  Panel,
  Form,
  Person,
  Pages,
  useData,
  Feedback,
  Empty,
} from '../components/ui'
export function Auth({ register }) {
  return (
    <Panel title={register ? 'Create your account' : 'Log in'} icon="buddy">
      <Form
        label={register ? 'Register' : 'Log in'}
        submit={(data) => authenticate(data, register)}
        after={() => (location.hash = 'home')}
      >
        <label>
          {register ? 'Username' : 'Username or email'}
          <input
            required
            autoComplete="username"
            name="username"
            pattern={register ? '[A-Za-z0-9_]{3,24}' : undefined}
            title={
              register ? '3–24 letters, numbers or underscores' : undefined
            }
          />
        </label>
        {register && (
          <label>
            Email
            <input name="email" type="email" autoComplete="email" required />
          </label>
        )}
        <label>
          Password
          <input
            type="password"
            name="password"
            maxLength={256}
            required
            autoComplete={register ? 'new-password' : 'current-password'}
          />
        </label>
        {register && (
          <label>
            Confirm password
            <input
              type="password"
              name="confirm"
              required
              autoComplete="new-password"
            />
          </label>
        )}
        <label>
          <input name="remember" type="checkbox" /> Remember me
        </label>
      </Form>
      <a href={register ? '#login' : '#register'}>
        {register ? 'Already registered? Log in' : 'Create an account'}
      </a>
    </Panel>
  )
}
function Edit({ u, done }) {
  const [avatar, set] = useState(u.avatar)
  return (
    <Form submit={saveProfile} after={done}>
      <fieldset>
        <legend>Choose your avatar</legend>
        {[
          'buddy',
          'dolphin',
          'fish',
          'clownfish',
          'clover',
          'star',
          'globe',
          'heart',
          'drop',
        ].map((a) => (
          <label key={a}>
            <input
              type="radio"
              name="avatar"
              value={a}
              aria-label={a}
              checked={avatar === a}
              onChange={() => set(a)}
            />
            <Art name={a} />
          </label>
        ))}
      </fieldset>
      <label>
        Status
        <select name="status" defaultValue={u.settings.status}>
          {['Online', 'Away', 'Busy', 'Appear Offline'].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      <label>
        Biography
        <textarea name="bio" maxLength={600} defaultValue={u.bio} />
      </label>
      <label>
        Signature
        <input name="signature" maxLength={160} defaultValue={u.signature} />
      </label>
    </Form>
  )
}
function Activity({ user }) {
  const state = useData(() => activity(user.id))
  return (
    <>
      <p>
        <span className="badge">{user.rank}</span> · {user.posts} posts ·{' '}
        {user.threads} threads · {user.reputation} reputation
      </p>
      <h3>Recent activity</h3>
      {state.data?.map((p) => (
        <p key={p.id}>
          {p.op ? 'Started' : 'Replied to'}{' '}
          <a href={'#post/' + p.id}>{p.title}</a>
        </p>
      ))}
    </>
  )
}
export function Members() {
  const {
      route: { id, name, page },
      me,
    } = useApp(),
    [edit, set] = useState(false),
    single = name === 'member',
    state = useData(() => members(single ? id : null, page), [id, page]),
    u = state.data
  if (!u)
    return state.loading || state.error ? (
      <Feedback state={state} />
    ) : (
      <Empty>Member not found.</Empty>
    )
  return (
    <Panel icon="buddy" title={single ? 'Member profile' : 'Community members'}>
      {single ? (
        <>
          <Person user={u} large />
          <MemberTools u={u}/>
          {me&&u.id!==me.id&&<a href={'#compose/'+u.username} className="gel">Send message</a>}
          <p>
            {u.role} · {u.status} · Joined{' '}
            {new Date(u.created_at).toLocaleDateString()}
          </p>
          <p>{u.bio}</p>
          <em>{u.signature}</em>
          <Activity user={u}/>
          {me?.id === u.id && (
            <>
              <button className="gel" onClick={() => set(!edit)}>
                {edit ? 'Cancel' : 'Edit profile'}
              </button>
              {edit && <Edit u={me} done={() => set(false)} />}
            </>
          )}
        </>
      ) : (
        <>
          {u.slice(0, 20).map((m) => (
            <div key={m.id} className="board">
              <Person user={m} />
              {m.status}
            </div>
          ))}
          <Pages base="members/all" more={u.length > 20} page={page} />
        </>
      )}
    </Panel>
  )
}
import {MemberTools} from '../components/Moderation'
