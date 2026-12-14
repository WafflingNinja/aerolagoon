import React, { useEffect, useRef, useState } from 'react'
import { newGlide, stepGlide, W, H, DOLPHIN_X } from './glide'
import { useLoop, fitCanvas, sprite } from './loop'
import { tone } from '../lib/sound'

// Sprites are drawn once; each frame only copies them.
function makeSprites() {
  const bubble = (gold) =>
    sprite(28, 28, (c) => {
      const g = c.createRadialGradient(10, 9, 1, 14, 14, 13)
      g.addColorStop(0, '#ffffff')
      g.addColorStop(0.35, gold ? '#fff3a0cc' : '#d8fbffaa')
      g.addColorStop(1, gold ? '#ffb300aa' : '#38c8ff66')
      c.fillStyle = g
      c.beginPath()
      c.arc(14, 14, 12, 0, Math.PI * 2)
      c.fill()
      c.strokeStyle = '#ffffffd0'
      c.lineWidth = 1.5
      c.stroke()
    })
  const jelly = sprite(40, 46, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 24)
    g.addColorStop(0, '#ffd2f4')
    g.addColorStop(1, '#d94fb0')
    c.fillStyle = g
    c.beginPath()
    c.ellipse(20, 16, 17, 14, 0, Math.PI, 0)
    c.lineTo(37, 18)
    c.quadraticCurveTo(20, 24, 3, 18)
    c.closePath()
    c.fill()
    c.strokeStyle = '#e370c9'
    c.lineWidth = 2
    for (let i = 0; i < 5; i++) {
      c.beginPath()
      c.moveTo(8 + i * 6, 20)
      c.quadraticCurveTo(4 + i * 6, 32, 9 + i * 6, 44)
      c.stroke()
    }
    c.fillStyle = '#ffffffaa'
    c.beginPath()
    c.ellipse(13, 9, 5, 3, -0.5, 0, Math.PI * 2)
    c.fill()
  })
  const dolphin = sprite(64, 36, (c) => {
    const g = c.createLinearGradient(0, 4, 0, 32)
    g.addColorStop(0, '#a6f2ff')
    g.addColorStop(0.45, '#1e9be0')
    g.addColorStop(1, '#0b5aa6')
    c.fillStyle = g
    c.beginPath()
    c.moveTo(62, 20)
    c.quadraticCurveTo(52, 22, 44, 24)
    c.quadraticCurveTo(24, 32, 10, 24)
    c.lineTo(2, 30)
    c.lineTo(4, 18)
    c.lineTo(0, 8)
    c.lineTo(10, 15)
    c.quadraticCurveTo(26, 4, 44, 9)
    c.lineTo(40, 1)
    c.lineTo(50, 11)
    c.quadraticCurveTo(58, 14, 62, 20)
    c.fill()
    c.fillStyle = '#e8fbff'
    c.beginPath()
    c.ellipse(36, 22, 14, 4, 0.05, 0, Math.PI)
    c.fill()
    c.fillStyle = '#012a4a'
    c.beginPath()
    c.arc(50, 15, 2.2, 0, Math.PI * 2)
    c.fill()
  })
  return { bubble: bubble(false), gold: bubble(true), jelly, dolphin }
}

export default function Glide({ start, finish, sound }) {
  const canvas = useRef(null),
    wrap = useRef(null),
    game = useRef(null),
    input = useRef({ dir: 0, target: null, keys: new Set() }),
    sprites = useRef(null),
    ctx = useRef(null),
    [phase, setPhase] = useState('ready'), // ready, play, paused, over
    [hud, setHud] = useState({ score: 0, lives: 3 })
  useEffect(() => {
    ctx.current = fitCanvas(canvas.current, W, H)
    sprites.current = makeSprites()
    draw()
  }, [])
  function draw() {
    const c = ctx.current,
      s = game.current,
      sp = sprites.current
    const sea = c.createLinearGradient(0, 0, 0, H)
    sea.addColorStop(0, '#7fe3ff')
    sea.addColorStop(0.5, '#1c9ee6')
    sea.addColorStop(1, '#063d7d')
    c.fillStyle = sea
    c.fillRect(0, 0, W, H)
    // Light rays and sand scroll slowly for a sense of speed.
    const t = s?.t || 0
    c.fillStyle = '#ffffff14'
    for (let i = 0; i < 5; i++) {
      const x = ((i * 170 - t * 20) % (W + 200)) + 100
      c.beginPath()
      c.moveTo(x, 0)
      c.lineTo(x + 50, 0)
      c.lineTo(x - 60, H)
      c.lineTo(x - 120, H)
      c.fill()
    }
    c.fillStyle = '#f5d98a'
    c.beginPath()
    c.moveTo(0, H)
    for (let x = 0; x <= W; x += 32)
      c.lineTo(x, H - 14 - Math.sin((x + t * (s?.speed || 0)) / 60) * 6)
    c.lineTo(W, H)
    c.fill()
    if (!s) return
    for (const it of s.items) {
      const img = sp[it.kind]
      c.drawImage(img, it.x - img.w / 2, it.y - img.h / 2, img.w, img.h)
    }
    if (!(s.hurt > 0 && Math.floor(s.t * 12) % 2)) {
      c.save()
      c.translate(DOLPHIN_X, s.y)
      c.rotate(Math.max(-0.5, Math.min(0.5, s.vy / 700)))
      c.drawImage(sp.dolphin, -34, -18, 64, 36)
      c.restore()
    }
  }
  function begin() {
    game.current = newGlide()
    setHud({ score: 0, lives: 3 })
    setPhase('play')
    start()
    wrap.current.focus()
  }
  useLoop({
    running: phase === 'play',
    target: wrap,
    onPause: () => setPhase((p) => (p === 'play' ? 'paused' : p)),
    frame(dt) {
      const s = game.current,
        k = input.current.keys
      input.current.dir = (k.has('down') ? 1 : 0) - (k.has('up') ? 1 : 0)
      const events = stepGlide(s, dt, input.current)
      if (sound)
        for (const e of events)
          tone(e === 'hit' ? 180 : e === 'gold' ? 1100 : e === 'over' ? 140 : 760)
      draw()
      if (s.score !== hud.score || s.lives !== hud.lives) setHud({ score: s.score, lives: s.lives })
      if (s.over) {
        setPhase('over')
        finish(s.score)
      }
    },
  })
  const key = (down) => (e) => {
    const dir = { ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down' }[e.key]
    if (e.key === ' ' && down && phase !== 'play') {
      e.preventDefault()
      return phase === 'paused' ? setPhase('play') : begin()
    }
    if (e.key === 'p' && down)
      setPhase((p) => (p === 'play' ? 'paused' : p === 'paused' ? 'play' : p))
    if (!dir) return
    e.preventDefault()
    if (down) input.current.keys.add(dir)
    else input.current.keys.delete(dir)
  }
  const aim = (e) => {
    if (phase !== 'play' || (e.pointerType === 'mouse' && !e.buttons)) return
    const box = canvas.current.getBoundingClientRect()
    input.current.target = ((e.clientY - box.top) / box.height) * H
  }
  const release = () => (input.current.target = null)
  return (
    <div
      className="arena"
      ref={wrap}
      tabIndex={0}
      onKeyDown={key(true)}
      onKeyUp={key(false)}
      onBlur={() => input.current.keys.clear()}
      aria-label="Lagoon Glide game area"
    >
      <canvas
        ref={canvas}
        style={{ aspectRatio: `${W} / ${H}` }}
        onPointerDown={aim}
        onPointerMove={aim}
        onPointerUp={release}
        onPointerCancel={release}
      />
      <div className="hud" aria-live="off">
        <span>Score {hud.score}</span>
        <span aria-label={hud.lives + ' lives left'}>{'♥'.repeat(Math.max(0, hud.lives))}</span>
      </div>
      {phase !== 'play' && (
        <div className="overlay">
          {phase === 'over' && <b>Splash! You scored {hud.score}.</b>}
          {phase === 'paused' && <b>Paused</b>}
          <button
            className="gel lime"
            onClick={() => (phase === 'paused' ? setPhase('play') : begin())}
          >
            {phase === 'paused' ? 'Resume' : phase === 'over' ? 'Swim again' : 'Start swimming'}
          </button>
        </div>
      )}
    </div>
  )
}
