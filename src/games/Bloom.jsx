import React, { useMemo, useRef, useState } from 'react'
import { dailyBloom, press, solved, bloomScore } from './bloom'
import { dayNumber } from './random'
import { tone } from '../lib/sound'

const KEY = 'lagoon-bloom'
// Remembers that today's puzzle was solved on this device, with the moves it took.
function solvedToday(day) {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '{}')
    return v.day === day ? v : null
  } catch {
    return null
  }
}
export default function Bloom({ start, finish, sound }) {
  const day = dayNumber(),
    puzzle = useMemo(() => dailyBloom(day), [day]),
    [grid, setGrid] = useState(puzzle.grid),
    [moves, setMoves] = useState(0),
    [done, setDone] = useState(() => solvedToday(day)),
    began = useRef(false)
  function choose(i) {
    if (done) return
    if (!began.current) {
      began.current = true
      start()
    }
    const next = press(grid, i)
    setGrid(next)
    setMoves(moves + 1)
    if (sound) tone(next[i] ? 880 : 520)
    if (solved(next)) {
      const result = { day, moves: moves + 1, score: bloomScore(moves + 1, puzzle.par) }
      localStorage.setItem(KEY, JSON.stringify(result))
      setDone(result)
      finish(result.score)
    }
  }
  function reset() {
    setGrid(puzzle.grid)
    setMoves(0)
  }
  const date = new Date().toLocaleDateString(undefined, {
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  })
  return (
    <div className="arena bloom">
      <div className="hud static">
        <span>Puzzle for {date}</span>
        <span>Moves {done?.moves ?? moves}</span>
        <span>Par {puzzle.par}</span>
      </div>
      <div className="pond" role="grid" aria-label="Lily pond">
        {(done ? Array(25).fill(true) : grid).map((open, i) => (
          <button
            key={i}
            className={'lily' + (open ? ' open' : '')}
            aria-label={`Row ${Math.floor(i / 5) + 1}, column ${(i % 5) + 1}: ${open ? 'in bloom' : 'bud'}`}
            aria-pressed={open}
            disabled={!!done}
            onClick={() => choose(i)}
          >
            <span aria-hidden="true" />
          </button>
        ))}
      </div>
      {done ? (
        <p className="result">
          Solved in {done.moves} moves for {done.score} points. A new pond opens at midnight UTC.
        </p>
      ) : (
        <div className="row">
          <button className="gel white" onClick={reset} disabled={!moves}>
            Start over
          </button>
        </div>
      )}
    </div>
  )
}
