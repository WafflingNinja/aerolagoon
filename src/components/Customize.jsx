import React, { useEffect, useRef } from 'react'
import { X, Lock } from 'lucide-react'
import { useApp } from './ui'
import {
  THEMES,
  THEME_LABELS,
  ACCENTS,
  LOCKED_ACCENTS,
  BACKGROUNDS,
  EFFECTS,
  SIZES,
  DENSITIES,
  DEFAULT_LOOK,
} from '../lib/look'
import { unlockedIds, byId } from '../lib/achievements'

// Every choice applies straight away, so the page itself is the preview.
function Choice({ name, value, current, set, children, disabled, title, className = '' }) {
  return (
    <label className={'choice ' + className} title={title}>
      <input
        type="radio"
        name={name}
        value={value}
        checked={current === value}
        disabled={disabled}
        onChange={() => set(value)}
      />
      {children}
    </label>
  )
}
export default function Customize({ close }) {
  const { look, setLook, me } = useApp(),
    ref = useRef(null),
    unlocked = unlockedIds()
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    const opener = document.activeElement
    return () => opener?.focus?.()
  }, [])
  const field = (key) => (value) =>
    setLook({ [key]: value, ...(key === 'effects' && { chosen: true }) })
  return (
    <dialog ref={ref} className="customize" aria-labelledby="customize-title" onClose={close}>
      <div className="row">
        <h2 id="customize-title">Customize AeroLagoon</h2>
        <span className="spacer" />
        <button className="gel" aria-label="Close" onClick={() => ref.current.close()}>
          <X size={18} />
        </button>
      </div>
      <p className="hint">
        Changes apply at once.{' '}
        {me ? 'They are saved to your account.' : 'They are saved on this device.'}
      </p>
      <fieldset>
        <legend>Theme</legend>
        <div className="swatches">
          {THEMES.map((t) => (
            <Choice
              key={t}
              name="theme"
              value={t}
              current={look.theme}
              set={field('theme')}
              className="theme-card"
            >
              <span className={'mini-sky t-' + t} aria-hidden="true">
                <i />
              </span>
              {THEME_LABELS[t]}
            </Choice>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>Accent colour</legend>
        <div className="swatches accents">
          {Object.entries(ACCENTS).map(([id, color]) => {
            const need = LOCKED_ACCENTS[id],
              locked = need && !unlocked.has(need)
            return (
              <Choice
                key={id}
                name="accent"
                value={id}
                current={look.accent}
                set={field('accent')}
                disabled={locked}
                title={locked ? `Unlock with the “${byId[need].name}” achievement` : undefined}
              >
                <span
                  className={'dot-swatch' + (color ? '' : ' theme-dot')}
                  style={color ? { background: color } : undefined}
                  aria-hidden="true"
                >
                  {locked && <Lock size={12} />}
                </span>
                {id === 'theme' ? 'Theme' : id[0].toUpperCase() + id.slice(1)}
              </Choice>
            )
          })}
        </div>
      </fieldset>
      <fieldset>
        <legend>Background</legend>
        <div className="swatches">
          {Object.entries(BACKGROUNDS).map(([id, label]) => (
            <Choice
              key={id}
              name="background"
              value={id}
              current={look.background}
              set={field('background')}
            >
              {label}
            </Choice>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>Effects</legend>
        <div className="stack">
          {Object.entries(EFFECTS).map(([id, label]) => (
            <Choice
              key={id}
              name="effects"
              value={id}
              current={look.effects}
              set={field('effects')}
            >
              {label}
            </Choice>
          ))}
        </div>
        {matchMedia('(prefers-reduced-motion: reduce)').matches && (
          <small>Your device asks for reduced motion, so motion stays off whatever you pick.</small>
        )}
      </fieldset>
      <div className="row split">
        <fieldset>
          <legend>Text size</legend>
          <div className="swatches">
            {Object.entries(SIZES).map(([id, label]) => (
              <Choice key={id} name="size" value={id} current={look.size} set={field('size')}>
                {label}
              </Choice>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>Density</legend>
          <div className="swatches">
            {Object.entries(DENSITIES).map(([id, label]) => (
              <Choice
                key={id}
                name="density"
                value={id}
                current={look.density}
                set={field('density')}
              >
                {label}
              </Choice>
            ))}
          </div>
        </fieldset>
      </div>
      <label className="check">
        <input
          type="checkbox"
          checked={look.cursors}
          onChange={(e) => setLook({ cursors: e.target.checked })}
        />
        Retro mouse pointers
      </label>
      <div className="row">
        <button className="gel white" onClick={() => setLook({ ...DEFAULT_LOOK })}>
          Reset to defaults
        </button>
        <span className="spacer" />
        <button className="gel lime" onClick={() => ref.current.close()}>
          Done
        </button>
      </div>
    </dialog>
  )
}
