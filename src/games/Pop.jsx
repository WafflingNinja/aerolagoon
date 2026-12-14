import React, { useEffect, useRef, useState } from 'react'
import { newPop, stepPop, tapPop, multiplier, PW, PH, ROUND } from './pop'
import { useLoop, fitCanvas, sprite } from './loop'
import { tone } from '../lib/sound'

function bubbleSprite(kind) {
  return sprite(64, 64, (c) => {
    if (kind === 'urchin') {
      c.fillStyle = '#3a1f5c'
      c.beginPath()
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * Math.PI * 2,
          r = i % 2 ? 31 : 20
        c.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r)
      }
      c.fill()
      const g = c.createRadialGradient(26, 24, 2, 32, 32, 20)
      g.addColorStop(0, '#b38cff')
      g.addColorStop(1, '#4b2482')
      c.fillStyle = g
      c.beginPath()
      c.arc(32, 32, 19, 0, Math.PI * 2)
      c.fill()
      return
    }
    const g = c.createRadialGradient(24, 20, 2, 32, 32, 31)
    g.addColorStop(0, '#ffffff')
    g.addColorStop(0.3, kind === 'gold' ? '#fff4a8d0' : '#e6fdffa0')
    g.addColorStop(0.85, kind === 'gold' ? '#ffb000b0' : '#5fd7ff55')
    g.addColorStop(1, kind === 'gold' ? '#ff8a00' : '#ffffffd0')
    c.fillStyle = g
    c.beginPath()
    c.arc(32, 32, 30, 0, Math.PI * 2)
    c.fill()
    c.strokeStyle = '#ffffffe0'
    c.lineWidth = 2
    c.stroke()
    c.strokeStyle = '#ffb6ec90'
    c.beginPath()
    c.arc(32, 32, 24, 0.4, 1.4)
    c.stroke()
  })
}

export default function Pop({ start, finish, sound }) {
  const canvas = useRef(null),
    wrap = useRef(null),
    game = useRef(null),
    ctx = useRef(null),
    sprites = useRef(null),
    [phase, setPhase] = useState('ready'),
    [hud, setHud] = useState({ score: 0, left: ROUND, combo: 0 })
  useEffect(() => {
    ctx.current = fitCanvas(canvas.current, PW, PH)
    sprites.current = {
      bubble: bubbleSprite('bubble'),
      gold: bubbleSprite('gold'),
      urchin: bubbleSprite('urchin'),
    }
    draw()
  }, [])
  function draw() {
    const c = ctx.current,
      s = game.current
    const g = c.createLinearGradient(0, 0, 0, PH)
    g.addColorStop(0, '#0a5fae')
    g.addColorStop(1, '#2ad0ff')
    c.fillStyle = g
    c.fillRect(0, 0, PW, PH)
    if (!s) return
    for (const it of s.items)
      c.drawImage(sprites.current[it.kind], it.x - it.r, it.y - it.r, it.r * 2, it.r * 2)
    c.textAlign = 'center'
    c.font = 'bold 18px "Segoe UI", sans-serif'
    for (const ring of s.rings) {
      const k = ring.age / 0.6
      c.globalAlpha = 1 - k
      c.strokeStyle = '#ffffff'
      c.lineWidth = 2
      c.beginPath()
      c.arc(ring.x, ring.y, ring.r * (1 + k), 0, Math.PI * 2)
      c.stroke()
      c.fillStyle = ring.text.startsWith('-') ? '#ffd0d0' : '#fffbd0'
      c.fillText(ring.text, ring.x, ring.y - 20 * k)
      c.globalAlpha = 1
    }
  }
  function begin() {
    game.current = newPop()
    setHud({ score: 0, left: ROUND, combo: 0 })
    setPhase('play')
    start()
  }
  useLoop({
    running: phase === 'play',
    target: wrap,
    onPause: () => setPhase((p) => (p === 'play' ? 'paused' : p)),
    frame(dt) {
      const s = game.current
      stepPop(s, dt)
      draw()
      const left = Math.ceil(ROUND - s.t)
      if (left !== hud.left || s.score !== hud.score || s.combo !== hud.combo)
        setHud({ score: s.score, left, combo: s.combo })
      if (s.over) {
        setPhase('over')
        finish(s.score)
      }
    },
  })
  function tap(e) {
    if (phase !== 'play') return
    const box = canvas.current.getBoundingClientRect()
    const result = tapPop(
      game.current,
      ((e.clientX - box.left) / box.width) * PW,
      ((e.clientY - box.top) / box.height) * PH,
    )
    if (result && sound)
      tone(
        result === 'ouch'
          ? 170
          : result === 'gold'
            ? 1250
            : 600 + Math.min(game.current.combo, 20) * 30,
      )
  }
  return (
    <div className="arena" ref={wrap} aria-label="Pop Rush game area">
      <canvas ref={canvas} style={{ aspectRatio: `${PW} / ${PH}` }} onPointerDown={tap} />
      <div className="hud">
        <span>Score {hud.score}</span>
        <span>{hud.combo > 1 ? `Combo ${hud.combo} ×${multiplier(hud.combo)}` : ''}</span>
        <span>{hud.left}s</span>
      </div>
      {phase !== 'play' && (
        <div className="overlay">
          {phase === 'over' && (
            <b>
              Time! {hud.score} points, best combo {game.current?.best || 0}.
            </b>
          )}
          {phase === 'paused' && <b>Paused</b>}
          <button
            className="gel lime"
            onClick={() => (phase === 'paused' ? setPhase('play') : begin())}
          >
            {phase === 'paused' ? 'Resume' : phase === 'over' ? 'Play again' : 'Start popping'}
          </button>
        </div>
      )}
    </div>
  )
}
