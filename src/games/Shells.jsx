import React, { useEffect, useRef, useState } from 'react'
import { newShells, flip, settle, finished, shellScore } from './shells'
import { Art } from '../assets/svg/Art'
import { tone } from '../lib/sound'

export default function Shells({ start, finish, sound }) {
  const [state, set] = useState(null),
    [seconds, tick] = useState(0),
    began = useRef(0),
    [result, show] = useState(null)
  // Unmatched pairs turn back over after a moment.
  useEffect(() => {
    if (state?.picks.length !== 2) return
    const t = setTimeout(() => set(settle), 750)
    return () => clearTimeout(t)
  }, [state])
  // The clock only runs while a round is open and the tab is visible.
  useEffect(() => {
    if (!state || result) return
    const t = setInterval(() => {
      if (!document.hidden) tick(Math.floor((performance.now() - began.current) / 1000))
    }, 500)
    return () => clearInterval(t)
  }, [state, result])
  function begin() {
    set(newShells())
    show(null)
    tick(0)
    began.current = performance.now()
    start()
  }
  function choose(id) {
    if (!state || result) return
    const next = flip(state, id)
    if (next === state) return
    if (sound) tone(next.pairs > state.pairs ? 990 : 520)
    set(next)
    if (finished(next)) {
      const secs = (performance.now() - began.current) / 1000,
        score = shellScore(next.moves, secs)
      show({ score, moves: next.moves, secs: Math.round(secs) })
      finish(score)
    }
  }
  return (
    <div className="arena shells">
      <div className="hud static">
        <span>Moves {state?.moves ?? 0}</span>
        <span>Pairs {state?.pairs ?? 0} of 8</span>
        <span>{seconds}s</span>
      </div>
      <div className="shell-grid" role="grid" aria-label="Shells">
        {(state?.cards || Array.from({ length: 16 }, (_, id) => ({ id }))).map((c) => (
          <button
            key={c.id}
            className={'shell' + (c.open || c.done ? ' open' : '') + (c.done ? ' done' : '')}
            disabled={!state || c.done || !!result}
            aria-label={c.open || c.done ? c.icon : 'Hidden shell'}
            onClick={() => choose(c.id)}
          >
            <span className="face back" aria-hidden="true" />
            <span className="face front" aria-hidden="true">
              {c.icon && <Art name={c.icon} size={40} />}
            </span>
          </button>
        ))}
      </div>
      {(!state || result) && (
        <div className="overlay">
          {result && (
            <b>
              All pairs in {result.moves} moves and {result.secs}s: {result.score} points.
            </b>
          )}
          <button className="gel lime" onClick={begin}>
            {result ? 'Shuffle again' : 'Start matching'}
          </button>
        </div>
      )}
    </div>
  )
}
