import React, { useEffect, useRef, useState } from 'react'
import { Panel, useApp, RoleBadge } from '../components/ui'
import { Art } from '../assets/svg/Art'
import { GAME_INFO, GAME_IDS, maxScore } from '../games/rules'
import { localBests, recordLocal } from '../games/scores'
import { startRound, submitRound, leaderboard } from '../api/games'
import { ACHIEVEMENTS, unlockedIds, checkScores } from '../lib/achievements'
import '../styles/games.css'
import { to } from '../router'

// Each game is its own download, fetched only when someone opens it.
const GAMES = {
  glide: React.lazy(() => import('../games/Glide')),
  pop: React.lazy(() => import('../games/Pop')),
  shells: React.lazy(() => import('../games/Shells')),
  bloom: React.lazy(() => import('../games/Bloom')),
}

function Leaderboard({ game, version }) {
  const daily = !!GAME_INFO[game].daily,
    [rows, set] = useState(null),
    { me } = useApp()
  useEffect(() => {
    let live = true
    set(null)
    leaderboard(game, daily)
      .then((r) => live && set(r))
      .catch(() => live && set('error'))
    return () => {
      live = false
    }
  }, [game, version])
  return (
    <Panel title={daily ? 'Today’s top ten' : 'Top ten'} icon="star" className="scores">
      {rows === null ? (
        <p role="status">Loading scores…</p>
      ) : rows === 'error' ? (
        <p>The leaderboard is not available right now.</p>
      ) : !rows.length ? (
        <p>No scores yet. {me ? 'Yours could be the first.' : 'Log in to put your name here.'}</p>
      ) : (
        <ol className="ranking">
          {rows.map((r) => (
            <li key={r.user_id} className={r.user_id === me?.id ? 'mine' : ''}>
              <Art name={r.avatar} size={24} />
              <a href={to('#member/' + r.user_id)}>{r.username}</a>
              <RoleBadge role={r.role} />
              <b>{r.score.toLocaleString()}</b>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  )
}

function Play({ game }) {
  const { me, sound } = useApp(),
    info = GAME_INFO[game],
    Game = GAMES[game],
    session = useRef(null),
    began = useRef(0),
    [note, say] = useState(''),
    [version, bump] = useState(0),
    [best, setBest] = useState(() => localBests()[game])
  const start = () => {
    began.current = performance.now()
    say('')
    // Members get a round on the server so the score can be saved. Guests just play.
    session.current = me ? startRound(game).catch(() => null) : null
  }
  const finish = async (score) => {
    const ms = performance.now() - began.current
    if (recordLocal(game, score)) setBest(score)
    checkScores(localBests())
    if (!session.current) {
      if (!me) say('Log in to save your score to the leaderboard.')
      return
    }
    const id = await session.current
    session.current = null
    if (!id) return say('Scores cannot be saved right now.')
    // Allow for the time the start request took to arrive.
    const allowed = Math.min(score, Math.max(0, maxScore(game, ms - 600)))
    try {
      const saved = await submitRound(id, allowed)
      say(`Saved. Your best is ${saved.best.toLocaleString()}, place ${saved.place} on the board.`)
      bump((v) => v + 1)
    } catch (e) {
      say(e.code === 'P0001' ? e.message : 'Your score could not be saved.')
    }
  }
  return (
    <div className="game-page">
      <Panel title={info.name} icon={info.icon} className="game-panel">
        <div className="row">
          <a href={to('games')}>‹ All games</a>
          <span className="spacer" />
          <small>Your best: {best ? best.toLocaleString() : 'none yet'}</small>
        </div>
        <p className="controls">{info.controls}</p>
        <React.Suspense fallback={<p role="status">Loading the game…</p>}>
          <Game start={start} finish={finish} sound={sound} />
        </React.Suspense>
        <p role="status" className="saved">
          {note}
        </p>
      </Panel>
      <Leaderboard game={game} version={version} />
    </div>
  )
}

function Hub() {
  const bests = localBests(),
    unlocked = unlockedIds()
  return (
    <>
      <Panel title="Lagoon Arcade" icon="cd" className="arcade">
        <p className="arcade-intro">
          Four small games made for AeroLagoon. Play as a guest, or log in to put your best scores
          on the leaderboards and show them on your profile.
        </p>
        <div className="cabinets">
          {GAME_IDS.map((id) => {
            const g = GAME_INFO[id]
            return (
              <a key={id} className={'cabinet c-' + id} href={to('#game/' + id)}>
                <span className="screen" aria-hidden="true">
                  <Art name={g.icon} size={64} />
                </span>
                <b>{g.name}</b>
                <small>{g.blurb}</small>
                <span className="best">
                  {g.daily
                    ? 'New puzzle every day'
                    : bests[id]
                      ? `Your best: ${bests[id].toLocaleString()}`
                      : 'Not played yet'}
                </span>
              </a>
            )
          })}
        </div>
      </Panel>
      <Panel title="Achievements" icon="star" className="achievements">
        <p>
          {unlocked.size} of {ACHIEVEMENTS.length} unlocked on this device. Some unlock new accent
          colours in Customize and new banners for your profile.
        </p>
        <ul className="trophies">
          {ACHIEVEMENTS.map((a) => (
            <li key={a.id} className={unlocked.has(a.id) ? 'got' : ''}>
              <Art name={a.icon} size={34} />
              <span>
                <b>{a.name}</b>
                <small>
                  {unlocked.has(a.id)
                    ? a.text
                    : a.id === 'explorer'
                      ? 'A secret. ' + a.text
                      : a.text}
                </small>
              </span>
            </li>
          ))}
        </ul>
      </Panel>
    </>
  )
}

export function Games() {
  const {
    route: { name, id },
  } = useApp()
  if (name === 'game' && GAME_INFO[id]) return <Play key={id} game={id} />
  return <Hub />
}
