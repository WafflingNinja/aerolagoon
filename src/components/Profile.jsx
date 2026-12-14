import React, { useEffect, useState } from 'react'
import { ArrowUp, ArrowDown, Lock } from 'lucide-react'
import { Art } from '../assets/svg/Art'
import { useApp, Form } from './ui'
import { profileStyle, memberBests, saveProfileStyle } from '../api/games'
import { GAME_INFO, GAME_IDS } from '../games/rules'
import { byId, scoreAchievements } from '../lib/achievements'
import { ACCENTS } from '../lib/look'
import { to } from '../router'

// Profile decoration. Banner and accent are names from fixed lists (checked again by the
// database), never colours or URLs typed by a member. The mood line is shown as plain text.
export const BANNERS = {
  lagoon: { label: 'Lagoon' },
  sunset: { label: 'Sunset' },
  night: { label: 'Night swim' },
  reef: { label: 'Coral reef' },
  meadow: { label: 'Meadow' },
  golden: { label: 'Golden glide', game: 'glide', score: 1000 },
  tidepool: { label: 'Tide pool', game: 'bloom', score: 1 },
  starfield: { label: 'Starfield', game: 'pop', score: 600 },
}
export const SECTIONS = {
  about: 'About',
  badges: 'Badges',
  games: 'Game scores',
  activity: 'Activity',
}
export const DEFAULT_STYLE = {
  banner: 'lagoon',
  accent: 'aqua',
  mood: '',
  sections: ['about', 'badges', 'games', 'activity'],
  showcase: null,
}
const PROFILE_ACCENTS = Object.keys(ACCENTS).filter((a) => a !== 'theme')
export const bannerUnlocked = (id, bests) => {
  const b = BANNERS[id]
  return !!b && (!b.game || (bests?.[b.game] ?? 0) >= b.score)
}
// Forum badges from public counts, plus game badges from saved best scores.
export function badgesFor(user, bests) {
  const list = []
  if (user.posts >= 1)
    list.push({ id: 'first', name: 'First splash', icon: 'drop', text: 'Wrote a first post.' })
  if (user.posts >= 50)
    list.push({ id: 'regular', name: 'Regular', icon: 'chat', text: 'Wrote 50 posts.' })
  if (Date.now() - new Date(user.created_at) > 365 * 864e5)
    list.push({ id: 'veteran', name: 'Old salt', icon: 'globe', text: 'Member for a year.' })
  for (const id of scoreAchievements(bests)) list.push(byId[id])
  return list
}

// Loads a member's decoration and best scores. Both fall back quietly when unavailable.
export function useProfileExtras(userId, revision) {
  const [extras, set] = useState({ style: DEFAULT_STYLE, bests: {} })
  useEffect(() => {
    let live = true
    Promise.all([
      profileStyle(userId).catch(() => null),
      memberBests(userId).catch(() => ({})),
    ]).then(([style, bests]) => live && set({ style: { ...DEFAULT_STYLE, ...style }, bests }))
    return () => {
      live = false
    }
  }, [userId, revision])
  return extras
}

export function Banner({ style, user, children }) {
  return (
    <div
      className={'profile-banner b-' + style.banner}
      style={{ '--profile-accent': ACCENTS[style.accent] || ACCENTS.aqua }}
    >
      <span className="banner-art" aria-hidden="true" />
      <div className="banner-person">
        <span className="banner-avatar">
          <Art name={user.avatar} size={72} />
        </span>
        <div>
          {children}
          {style.mood && <p className="mood">{style.mood}</p>}
        </div>
      </div>
    </div>
  )
}

export function Badges({ user, bests }) {
  const list = badgesFor(user, bests)
  if (!list.length) return <p>No badges yet.</p>
  return (
    <ul className="badge-shelf">
      {list.map((b) => (
        <li key={b.id} title={b.text}>
          <Art name={b.icon} size={30} />
          <span>{b.name}</span>
        </li>
      ))}
    </ul>
  )
}

export function Scores({ bests, showcase }) {
  const played = GAME_IDS.filter((g) => bests[g] > 0)
  if (!played.length)
    return (
      <p>
        No saved game scores yet. <a href={to('games')}>Visit the arcade</a>
      </p>
    )
  const order =
    showcase && played.includes(showcase)
      ? [showcase, ...played.filter((g) => g !== showcase)]
      : played
  return (
    <div className="score-cards">
      {order.map((g) => (
        <a
          key={g}
          href={to('#game/' + g)}
          className={'score-card' + (g === showcase ? ' star' : '')}
        >
          <Art name={GAME_INFO[g].icon} size={34} />
          <span>
            <small>{GAME_INFO[g].name}</small>
            <b>{bests[g].toLocaleString()}</b>
          </span>
        </a>
      ))}
    </div>
  )
}

export function StyleEditor({ style, bests, done }) {
  const { refresh } = useApp(),
    [banner, setBanner] = useState(style.banner),
    [accent, setAccent] = useState(style.accent),
    [sections, setSections] = useState(style.sections),
    move = (i, by) => {
      const next = [...sections]
      ;[next[i], next[i + by]] = [next[i + by], next[i]]
      setSections(next)
    }
  return (
    <Form
      className="style-editor"
      label="Save profile look"
      submit={async (v) => {
        await saveProfileStyle({ banner, accent, mood: v.mood, sections, showcase: v.showcase })
      }}
      after={() => {
        refresh()
        done()
      }}
    >
      <fieldset>
        <legend>Banner</legend>
        <div className="swatches">
          {Object.entries(BANNERS).map(([id, b]) => {
            const open = bannerUnlocked(id, bests)
            return (
              <label
                key={id}
                className="choice banner-choice"
                title={open ? undefined : `Score ${b.score} in ${GAME_INFO[b.game].name} to unlock`}
              >
                <input
                  type="radio"
                  name="banner-pick"
                  checked={banner === id}
                  disabled={!open}
                  onChange={() => setBanner(id)}
                />
                <span className={'mini-banner b-' + id} aria-hidden="true">
                  {!open && <Lock size={14} />}
                </span>
                {b.label}
              </label>
            )
          })}
        </div>
      </fieldset>
      <fieldset>
        <legend>Profile colour</legend>
        <div className="swatches">
          {PROFILE_ACCENTS.map((id) => (
            <label key={id} className="choice">
              <input
                type="radio"
                name="accent-pick"
                checked={accent === id}
                onChange={() => setAccent(id)}
              />
              <span className="dot-swatch" style={{ background: ACCENTS[id] }} aria-hidden="true" />
              {id[0].toUpperCase() + id.slice(1)}
            </label>
          ))}
        </div>
      </fieldset>
      <label>
        Mood line (shown under your name, up to 80 characters)
        <input
          name="mood"
          maxLength={80}
          defaultValue={style.mood}
          placeholder="Listening to Lagoon Radio"
        />
      </label>
      <label>
        Game to feature first
        <select name="showcase" defaultValue={style.showcase || ''}>
          <option value="">None</option>
          {GAME_IDS.map((g) => (
            <option key={g} value={g}>
              {GAME_INFO[g].name}
            </option>
          ))}
        </select>
      </label>
      <fieldset>
        <legend>Sections and their order</legend>
        <ol className="section-order">
          {sections.map((id, i) => (
            <li key={id}>
              <span>{SECTIONS[id]}</span>
              <button
                type="button"
                className="gel white"
                aria-label={`Move ${SECTIONS[id]} up`}
                disabled={!i}
                onClick={() => move(i, -1)}
              >
                <ArrowUp size={14} />
              </button>
              <button
                type="button"
                className="gel white"
                aria-label={`Move ${SECTIONS[id]} down`}
                disabled={i === sections.length - 1}
                onClick={() => move(i, 1)}
              >
                <ArrowDown size={14} />
              </button>
              <button
                type="button"
                className="gel white"
                disabled={sections.length === 1}
                onClick={() => setSections(sections.filter((s) => s !== id))}
              >
                Hide
              </button>
            </li>
          ))}
        </ol>
        {Object.keys(SECTIONS)
          .filter((id) => !sections.includes(id))
          .map((id) => (
            <button
              type="button"
              key={id}
              className="gel white"
              onClick={() => setSections([...sections, id])}
            >
              Show {SECTIONS[id]}
            </button>
          ))}
      </fieldset>
    </Form>
  )
}
