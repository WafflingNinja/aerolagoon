import React, { useState } from 'react'
import { members, authenticate, saveProfile, requestReset, setNewPassword } from '../api/auth'
import { PASSWORD_HELP } from '../lib/validate'
import { MIN_AGE } from '../legal/operator'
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
  systemAccount,
} from '../components/ui'
export function Auth({ register, gate }) {
  const { me } = useApp()
  if (me && !gate)
    return (
      <Panel title="Already logged in" icon="buddy">
        <p>
          You are logged in as <b>{me.username}</b>. <a href="#home">Go to the home page</a>
        </p>
      </Panel>
    )
  return (
    <Panel title={register ? 'Create your account' : 'Log in'} icon="buddy">
      {gate && <p>Log in to see this page.</p>}
      <Form
        label={register ? 'Register' : 'Log in'}
        submit={(data) => authenticate(data, register)}
        after={() => {
          if (!gate) location.hash = 'home'
        }}
      >
        <label>
          {register ? 'Username' : 'Username or email'}
          <input
            required
            autoComplete="username"
            name="username"
            maxLength={register ? 24 : 254}
            pattern={register ? '[A-Za-z0-9_]{3,24}' : undefined}
            title={register ? '3–24 letters, numbers or underscores' : undefined}
          />
        </label>
        {register && (
          <label>
            Email
            <input name="email" type="email" autoComplete="email" maxLength={254} required />
          </label>
        )}
        <label>
          Password
          <input
            type="password"
            name="password"
            maxLength={256}
            minLength={register ? 10 : undefined}
            required
            autoComplete={register ? 'new-password' : 'current-password'}
            aria-describedby={register ? 'password-help' : undefined}
          />
        </label>
        {register && (
          <>
            <small id="password-help">{PASSWORD_HELP}</small>
            <label>
              Confirm password
              <input
                type="password"
                name="confirm"
                maxLength={256}
                required
                autoComplete="new-password"
              />
            </label>
            <label>
              <input name="age" type="checkbox" required /> I am at least {MIN_AGE} years old.
            </label>
            <label>
              <input name="terms" type="checkbox" required /> I have read and accept the{' '}
              <a href="#terms" target="_blank" rel="noopener">
                Terms of Service
              </a>
              , the{' '}
              <a href="#privacy" target="_blank" rel="noopener">
                Privacy Policy
              </a>{' '}
              and the{' '}
              <a href="#rules" target="_blank" rel="noopener">
                Community Rules
              </a>
              .
            </label>
          </>
        )}
        <label>
          <input name="remember" type="checkbox" /> Remember me on this device
        </label>
        <Captcha />
      </Form>
      <p>
        <a href={register ? '#login' : '#register'}>
          {register ? 'Already registered? Log in' : 'Create an account'}
        </a>
        {!register && (
          <>
            {' · '}
            <a href="#forgot">Forgot your password?</a>
          </>
        )}
      </p>
    </Panel>
  )
}
export function Forgot() {
  return (
    <Panel title="Reset your password" icon="buddy">
      <p>Enter the email address of your account and we will send you a reset link.</p>
      <Form label="Send reset link" submit={requestReset} after={() => {}}>
        <label>
          Email
          <input name="email" type="email" autoComplete="email" maxLength={254} required />
        </label>
        <Captcha />
      </Form>
      <a href="#login">Back to log in</a>
    </Panel>
  )
}
export function Reset() {
  const { uid } = useApp()
  if (!uid)
    return (
      <Panel title="Choose a new password" icon="buddy">
        <p>
          This reset link has expired or was already used. <a href="#forgot">Request a new one</a>
        </p>
      </Panel>
    )
  return (
    <Panel title="Choose a new password" icon="buddy">
      <Form label="Change password" submit={setNewPassword} after={() => (location.hash = 'home')}>
        <label>
          New password
          <input
            type="password"
            name="password"
            maxLength={256}
            minLength={10}
            required
            autoComplete="new-password"
          />
        </label>
        <small>{PASSWORD_HELP}</small>
        <label>
          Confirm new password
          <input
            type="password"
            name="confirm"
            maxLength={256}
            required
            autoComplete="new-password"
          />
        </label>
      </Form>
    </Panel>
  )
}
function Edit({ u, done }) {
  const [avatar, set] = useState(u.avatar)
  return (
    <Form submit={saveProfile} after={done}>
      <fieldset>
        <legend>Choose your avatar</legend>
        {['buddy', 'dolphin', 'fish', 'clownfish', 'clover', 'star', 'globe', 'heart', 'drop'].map(
          (a) => (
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
          ),
        )}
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
        {!systemAccount(user.role) && (
          <>
            <span className="badge">{user.rank}</span> ·{' '}
          </>
        )}
        {user.posts} posts · {user.threads} threads · {user.reputation} reputation
      </p>
      <h3>Recent activity</h3>
      {state.data?.map((p) => (
        <p key={p.id}>
          {p.op ? 'Started' : 'Replied to'} <a href={'#post/' + p.id}>{p.title}</a>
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
          <MemberTools u={u} />
          {me && u.id !== me.id && !systemAccount(u.role) && (
            <a href={'#compose/' + u.username} className="gel">
              Send message
            </a>
          )}
          {systemAccount(u.role) ? (
            <p className="system-note">
              {u.role === 'bot'
                ? 'This is an automated account run by the AeroLagoon team. It is not a person and cannot read messages.'
                : 'This is the official account of the AeroLagoon team. To reach a person, message an administrator.'}
            </p>
          ) : (
            <p>
              {u.role} · {u.status} · Joined {new Date(u.created_at).toLocaleDateString()}
            </p>
          )}
          <p>{u.bio}</p>
          <em>{u.signature}</em>
          <Activity user={u} />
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
import { MemberTools } from '../components/Moderation'
import { Captcha } from '../components/Captcha'
