import { to, go } from '../router'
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
  RoleBadge,
} from '../components/ui'
import {
  Banner,
  Badges as ProfileBadges,
  Scores,
  StyleEditor,
  useProfileExtras,
} from '../components/Profile'
export function Auth({ register, gate }) {
  const { me } = useApp()
  if (me && !gate)
    return (
      <Panel title="Already logged in" icon="buddy">
        <p>
          You are logged in as <b>{me.username}</b>. <a href={to('home')}>Go to the home page</a>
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
          if (!gate) go('home')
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
              <a href={to('terms')} target="_blank" rel="noopener">
                Terms of Service
              </a>
              , the{' '}
              <a href={to('privacy')} target="_blank" rel="noopener">
                Privacy Policy
              </a>{' '}
              and the{' '}
              <a href={to('rules')} target="_blank" rel="noopener">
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
        <a href={to(register ? 'login' : 'register')}>
          {register ? 'Already registered? Log in' : 'Create an account'}
        </a>
        {!register && (
          <>
            {' · '}
            <a href={to('forgot')}>Forgot your password?</a>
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
      <a href={to('login')}>Back to log in</a>
    </Panel>
  )
}
export function Reset() {
  const { uid } = useApp()
  if (!uid)
    return (
      <Panel title="Choose a new password" icon="buddy">
        <p>
          This reset link has expired or was already used.{' '}
          <a href={to('forgot')}>Request a new one</a>
        </p>
      </Panel>
    )
  return (
    <Panel title="Choose a new password" icon="buddy">
      <Form label="Change password" submit={setNewPassword} after={() => go('home')}>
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
          {p.op ? 'Started' : 'Replied to'} <a href={to('#post/' + p.id)}>{p.title}</a>
        </p>
      ))}
    </>
  )
}
function Profile({ u }) {
  const { me, revision } = useApp(),
    [edit, set] = useState(''),
    { style, bests } = useProfileExtras(u.id, revision),
    system = systemAccount(u.role),
    sections = {
      about: (
        <section key="about" className="profile-section">
          <h3>About</h3>
          {system ? (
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
          {u.bio && <p>{u.bio}</p>}
          {u.signature && <em>{u.signature}</em>}
        </section>
      ),
      badges: (
        <section key="badges" className="profile-section">
          <h3>Badges</h3>
          <ProfileBadges user={u} bests={bests} />
        </section>
      ),
      games: (
        <section key="games" className="profile-section">
          <h3>Game scores</h3>
          <Scores bests={bests} showcase={style.showcase} />
        </section>
      ),
      activity: (
        <section key="activity" className="profile-section">
          <Activity user={u} />
        </section>
      ),
    }
  return (
    <div className="profile">
      <Banner style={style} user={u}>
        <h2>
          {u.username} <RoleBadge role={u.role} />
        </h2>
        <small>
          <i className={'dot ' + u.status} /> {u.status}
        </small>
      </Banner>
      <div className="row profile-tools">
        <MemberTools u={u} />
        {me && u.id !== me.id && !system && (
          <a href={to('#compose/' + u.username)} className="gel">
            Send message
          </a>
        )}
        {me?.id === u.id && (
          <>
            <button className="gel" onClick={() => set(edit === 'profile' ? '' : 'profile')}>
              {edit === 'profile' ? 'Cancel' : 'Edit profile'}
            </button>
            <button className="gel" onClick={() => set(edit === 'look' ? '' : 'look')}>
              {edit === 'look' ? 'Cancel' : 'Decorate profile'}
            </button>
          </>
        )}
      </div>
      {edit === 'profile' && <Edit u={me} done={() => set('')} />}
      {edit === 'look' && <StyleEditor style={style} bests={bests} done={() => set('')} />}
      {(system ? ['about', 'activity'] : style.sections).map((id) => sections[id])}
    </div>
  )
}
export function Members() {
  const {
      route: { id, name, page },
    } = useApp(),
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
        <Profile u={u} />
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
import '../styles/profile.css'
