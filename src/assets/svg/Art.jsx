import React from 'react'
const colors = {
  blue: ['#bffbff', '#128ef4', '#043c96'],
  green: ['#efff95', '#89dc03', '#197c04'],
  orange: ['#fff897', '#ff9522', '#cd3700'],
  red: ['#ffe5f2', '#ff4573', '#ae083e'],
  silver: ['#fff', '#a2e7ff', '#3174a6'],
  gold: ['#fffdb1', '#ffcc0c', '#db7200'],
}
export function Paint() {
  return (
    <svg width="0" height="0" className="defs" aria-hidden="true">
      <defs>
        {Object.entries(colors).map(([id, c]) => (
          <radialGradient key={id} id={id} cx="42%" cy="20%" r="80%">
            <stop stopColor={c[0]} />
            <stop offset=".55" stopColor={c[1]} />
            <stop offset="1" stopColor={c[2]} />
          </radialGradient>
        ))}
        <linearGradient id="shine" x2="0" y2="1">
          <stop stopColor="white" stopOpacity=".98" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </linearGradient>
      </defs>
    </svg>
  )
}
export function Art({ name, size = 38 }) {
  const blue = 'url(#blue)',
    green = 'url(#green)',
    orange = 'url(#orange)',
    silver = 'url(#silver)'
  let drawing
  switch (name) {
    case 'buddy':
      drawing = (
        <>
          <path d="M9 55Q10 31 32 30T55 55Q32 66 9 55" />
          <circle cx="32" cy="20" r="17" stroke="#ecfdff" />
          <ellipse cx="31" cy="13" rx="11" ry="6" fill="url(#shine)" />
        </>
      )
      break
    case 'globe':
      drawing = (
        <>
          <circle cx="32" cy="31" r="27" />
          <path
            fill={green}
            d="M6 25Q13 4 35 5L29 11 18 15 24 21 16 27 24 31 38 35 28 50 24 53 22 40 14 35ZM41 10L53 15 58 30 47 26 42 39 34 32 36 22 45 21 39 17Z"
          />
          <ellipse
            cx="32"
            cy="33"
            rx="33"
            ry="12"
            transform="rotate(-26 32 33)"
            stroke="white"
            strokeWidth="3"
            fill="none"
          />
        </>
      )
      break
    case 'clover':
      drawing = (
        <g fill={green}>
          {[0, 90, 180, 270].map((r) => (
            <path
              key={r}
              transform={`rotate(${r} 32 32)`}
              d="M32 34Q9 5 25 3Q29 2 32 7Q39 -2 45 8Q48 15 32 34"
            />
          ))}
        </g>
      )
      break
    case 'star':
      drawing = (
        <path fill="url(#gold)" d="M32 2L42 21 63 25 48 40 51 61 32 51 13 61 16 40 1 25 22 21Z" />
      )
      break
    case 'heart':
      drawing = <path fill="url(#red)" d="M32 59C-29 21 16 -10 32 14C48 -10 93 21 32 59" />
      break
    case 'flag':
      drawing = (
        <g transform="skewY(-8) translate(0 5)">
          {['red', 'green', 'blue', 'gold'].map((c, i) => (
            <rect
              key={c}
              x={(i % 2) * 26 + 6}
              y={Math.floor(i / 2) * 26 + 6}
              width="24"
              height="24"
              rx="7"
              fill={`url(#${c})`}
            />
          ))}
        </g>
      )
      break
    case 'cd':
      drawing = (
        <>
          <circle cx="28" cy="34" r="25" fill={silver} />
          <circle cx="28" cy="34" r="6" fill="white" />
          <path d="M38 9L59 3V38C59 49 42 49 44 41Q44 35 54 35V15L42 19V47C42 60 23 58 26 50Q27 45 38 44Z" />
        </>
      )
      break
    case 'dolphin':
      drawing = (
        <>
          <path d="M8 43Q-1 11 20 6L27 15Q47 7 54 27L63 29Q64 36 47 36L33 34Q29 44 19 44L24 32Q9 32 8 49Q15 43 22 54Q11 56 8 52Q4 61 0 59L5 47Z" />
          <path fill={silver} d="M11 36Q16 22 39 28L59 34Q52 38 34 34L21 31Z" />
          <circle cx="46" cy="25" r="2.4" fill="#032958" />
        </>
      )
      break
    case 'fish':
    case 'sad':
    case 'clownfish':
      drawing = (
        <g fill={orange}>
          <path d="M41 32L62 15 59 32 63 49Z M17 18Q24 1 41 13L36 22Z" />
          <ellipse cx="26" cy="33" rx="24" ry="19" />
          {name === 'clownfish' && (
            <path
              d="M19 15Q28 32 18 50M37 17Q44 33 36 49"
              fill="none"
              stroke="white"
              strokeWidth="6"
            />
          )}
          <path d="M29 33L43 29Q40 43 29 40" />
          <circle cx="13" cy="30" r="5" fill="white" />
          <circle cx="12" cy="31" r="3" fill="#10304e" />
          <path
            d={name === 'sad' ? 'M6 43Q10 37 15 42' : 'M6 39Q11 44 16 38'}
            stroke="#702d08"
            fill="none"
            strokeWidth="2"
          />
        </g>
      )
      break
    case 'drop':
      drawing = <path d="M32 2C26 17 9 28 9 41A23 21 0 1 0 55 41C55 28 37 13 32 2" />
      break
    case 'bubble':
      drawing = <circle cx="32" cy="32" r="28" fill={silver} stroke="white" strokeWidth="2" />
      break
    default:
      drawing = (
        <>
          <path d="M15 49C-7 38 1 7 32 7S72 45 34 51L11 60Z" />
          {[18, 32, 46].map((x) => (
            <circle key={x} cx={x} cy="31" r="4" fill="white" />
          ))}
        </>
      )
  }
  return (
    <svg
      width={size}
      height={size}
      className="art"
      viewBox="-2 -2 68 68"
      aria-hidden="true"
      fill={blue}
    >
      {drawing}
      {!['buddy', 'dolphin', 'flag', 'drop'].includes(name) && (
        <ellipse cx="29" cy="21" rx="17" ry="9" fill="url(#shine)" opacity=".76" />
      )}
    </svg>
  )
}
