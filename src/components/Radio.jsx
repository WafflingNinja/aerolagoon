import React, { useEffect, useRef, useState } from 'react'
import { Play, Pause, SkipBack, SkipForward, Volume1 } from 'lucide-react'
import { Art } from '../assets/svg/Art'
import { VIDEO, TRACKS, trackAt, clock } from '../lib/playlist'
import { to } from '../router'
// The privacy-enhanced YouTube host. Nothing loads from it until a visitor presses play.
const YOUTUBE = 'https://www.youtube-nocookie.com'
function saved() {
  try {
    const { track, volume } = JSON.parse(localStorage.getItem('lagoon-radio') || '{}')
    return {
      track: Number.isInteger(track) && TRACKS[track] ? track : 0,
      volume: Number.isFinite(volume) ? Math.min(100, Math.max(0, volume)) : 50,
    }
  } catch {
    return { track: 0, volume: 50 }
  }
}
// A small media player window. YouTube's terms require the player to stay visible,
// so the video area is always shown while the radio is on.
export function Radio() {
  const [initial] = useState(saved),
    [on, power] = useState(false),
    [playing, setPlaying] = useState(false),
    [index, setIndex] = useState(initial.track),
    [volume, setVolume] = useState(initial.volume),
    [time, setTime] = useState(TRACKS[initial.track].start),
    [start, setStart] = useState(TRACKS[initial.track].start),
    frame = useRef(),
    ready = useRef(false),
    track = TRACKS[index]
  function post(message) {
    frame.current?.contentWindow?.postMessage(
      JSON.stringify({ ...message, id: 'lagoon-radio', channel: 'widget' }),
      YOUTUBE,
    )
  }
  const command = (func, ...args) => post({ event: 'command', func, args })
  useEffect(() => {
    localStorage.setItem('lagoon-radio', JSON.stringify({ track: index, volume }))
  }, [index, volume])
  useEffect(() => {
    if (ready.current) command('setVolume', volume)
  }, [volume])
  useEffect(() => {
    if (!on) return
    // Ask the player to report its state until it answers.
    const knock = setInterval(() => ready.current || post({ event: 'listening' }), 250)
    function state(value) {
      if (typeof value !== 'number') return
      setPlaying(value === 1)
      // The compilation ended: start again from the first song.
      if (value === 0) {
        command('seekTo', 0, true)
        command('playVideo')
      }
    }
    function receive(e) {
      if (e.origin !== YOUTUBE || e.source !== frame.current?.contentWindow) return
      let data
      try {
        data = JSON.parse(e.data)
      } catch {
        return
      }
      if (data.event === 'onReady' || data.event === 'initialDelivery') {
        if (!ready.current) command('setVolume', volume)
        ready.current = true
      }
      if (data.event === 'onStateChange') state(data.info)
      if (data.event === 'infoDelivery' && data.info) {
        state(data.info.playerState)
        if (typeof data.info.currentTime === 'number') {
          setTime(data.info.currentTime)
          setIndex(trackAt(data.info.currentTime))
        }
      }
    }
    addEventListener('message', receive)
    return () => {
      clearInterval(knock)
      removeEventListener('message', receive)
      ready.current = false
    }
  }, [on])
  function go(i) {
    const next = (i + TRACKS.length) % TRACKS.length
    setIndex(next)
    setTime(TRACKS[next].start)
    if (!on) {
      setStart(TRACKS[next].start)
      power(true)
    } else {
      command('seekTo', TRACKS[next].start, true)
      command('playVideo')
    }
  }
  function toggle() {
    if (!on) power(true)
    else command(playing ? 'pauseVideo' : 'playVideo')
  }
  const length = track.end - track.start,
    elapsed = Math.min(length, Math.max(0, time - track.start))
  return (
    <section className="panel radio" aria-label="Lagoon Radio">
      <div className="bar">
        <Art name="cd" size={26} />
        <h2>Lagoon Radio</h2>
      </div>
      <div className="inside">
        <div className="screen">
          {on ? (
            <iframe
              ref={frame}
              title="Lagoon Radio YouTube player"
              src={`${YOUTUBE}/embed/${VIDEO}?enablejsapi=1&autoplay=1&playsinline=1&rel=0&start=${start}&origin=${encodeURIComponent(location.origin)}`}
              allow="autoplay; encrypted-media"
              referrerPolicy="strict-origin-when-cross-origin"
            />
          ) : (
            <button type="button" className="screen-off" onClick={toggle}>
              <Art name="cd" size={64} />
              <span>Press play to tune in</span>
            </button>
          )}
        </div>
        <div className="now" aria-live="polite">
          <b>{track.title}</b>
          <small>{track.artist || 'Unknown artist'}</small>
        </div>
        <div className="seek" aria-hidden="true">
          <i style={{ transform: `scaleX(${length ? elapsed / length : 0})` }} />
        </div>
        <div className="row deck">
          <small>{clock(elapsed)}</small>
          <span className="spacer" />
          <button
            type="button"
            aria-label="Previous song"
            onClick={() => go(elapsed > 3 ? index : index - 1)}
          >
            <SkipBack size={16} />
          </button>
          <button
            type="button"
            className="play"
            aria-label={playing ? 'Pause' : 'Play'}
            onClick={toggle}
          >
            {playing ? <Pause size={20} /> : <Play size={20} />}
          </button>
          <button type="button" aria-label="Next song" onClick={() => go(index + 1)}>
            <SkipForward size={16} />
          </button>
          <span className="spacer" />
          <small>{clock(length)}</small>
        </div>
        <label className="volume">
          <Volume1 size={16} aria-hidden="true" />
          <span className="sr">Volume</span>
          <input
            type="range"
            min="0"
            max="100"
            value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
          />
        </label>
        <details className="tracks">
          <summary>All {TRACKS.length} songs</summary>
          <ol>
            {TRACKS.map((t, i) => (
              <li key={i}>
                <button
                  type="button"
                  aria-current={i === index ? 'true' : undefined}
                  onClick={() => go(i)}
                >
                  <span>{t.title}</span>
                  <small>{t.artist}</small>
                </button>
              </li>
            ))}
          </ol>
        </details>
        <p className="fine">
          Plays from YouTube, which may set cookies once you press play.{' '}
          <a href={to('cookies')}>Details</a>
        </p>
      </div>
    </section>
  )
}
