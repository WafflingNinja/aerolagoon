import React, { useRef } from 'react'
import { unlock } from '../../lib/achievements'
const sequence = (length, fn) => Array.from({ length }, (_, i) => fn(i))
function Gradient({ id, colors, horizontal = false }) {
  return (
    <linearGradient id={id} x2={horizontal ? 1 : 0} y2={horizontal ? 0 : 1}>
      {colors.map((color, i) => (
        <stop key={i} offset={i / (colors.length - 1)} stopColor={color} />
      ))}
    </linearGradient>
  )
}
export function Sky() {
  return (
    <div className="sky" aria-hidden="true">
      <svg width="100%" height="100%" viewBox="0 0 1400 850" preserveAspectRatio="none">
        <defs>
          <Gradient id="grass" colors={['#e1ff75', '#88d71d', '#3fa10e', '#19763e']} />
          <Gradient id="grass2" colors={['#e4fc26', '#83ca0a', '#258c13']} />
          <Gradient id="cloud" colors={['#ffffff', '#ffffffed', '#ffffff11']} />
          <Gradient id="tower" horizontal colors={['#eaffff', '#8fd3ee', '#4da8dc', '#b8efff']} />
          <Gradient id="sea" colors={['#e2ffff', '#28e8f7', '#00a9e8', '#0073ba', '#69eaff']} />
          <Gradient id="leaf" colors={['#d7ff3e', '#8fd418', '#338f08', '#055938']} />
          <radialGradient id="sun">
            <stop stopColor="white" />
            <stop offset=".16" stopColor="#fffee4" />
            <stop offset=".4" stopColor="#fffccb88" />
            <stop offset="1" stopColor="#fff0" />
          </radialGradient>
          <g id="cumulus" fill="url(#cloud)">
            <path d="M0 110Q2 79 48 79Q49 39 103 44Q130 -8 186 15Q219 21 222 62Q260 40 285 78Q337 69 354 109Q203 137 0 110" />
            <ellipse cx="125" cy="84" rx="65" ry="39" />
            <ellipse cx="199" cy="91" rx="77" ry="39" />
            <ellipse cx="275" cy="106" rx="103" ry="22" />
          </g>
          <g id="skyline">
            {sequence(18, (i) => {
              const h = 30 + ((i * 43) % 87)
              return (
                <g key={i} transform={`translate(${i * 21} ${-h})`}>
                  <rect width="19" height={h} rx="2" fill="url(#tower)" />
                  <path stroke="#fff9" strokeDasharray="1 4" strokeWidth="16" d={`M9 3v${h - 4}`} />
                  <path stroke="#cdffff" d={`M14 2v${h}M8 -9v10`} />
                </g>
              )
            })}
          </g>
          <g id="frond" fill="url(#leaf)">
            <path d="M0 0Q76 -79 164 3Q99 -31 0 0" />
            {sequence(17, (i) => (
              <path
                key={i}
                transform={`translate(${13 + i * 8.4} ${-Math.sin(((i + 1) * Math.PI) / 18) * 26}) rotate(${i * 4 - 42})`}
                d={`M-6 0Q-7 16 -14 ${18 + Math.sin(i / 5) * 14}Q5 13 6 0Z`}
              />
            ))}
          </g>
          <g id="palm">
            <path d="M0 0Q-4 -91 36 -146Q2 -82 17 0Z" fill="#875221" />
            <path
              d="M5 -1Q0 -82 36 -146"
              stroke="#d6974d"
              strokeDasharray="3 5"
              strokeWidth="6"
              fill="none"
            />
            {[-55, -24, 8, 35, 70, 126, 161, 199].map((r, i) => (
              <use
                href="#frond"
                key={i}
                transform={`translate(34 -142) rotate(${r}) scale(${0.55 + (i % 3) * 0.1})`}
              />
            ))}
          </g>
        </defs>
        <circle cx="1100" cy="20" r="425" fill="url(#sun)" />
        <g opacity=".83" className="clouds">
          <use href="#cumulus" x="-105" y="130" />
          <use href="#cumulus" x="1060" y="198" />
          <use href="#cumulus" transform="translate(170 400) scale(1.8)" />
          <use href="#cumulus" transform="translate(870 330) scale(1.6)" />
        </g>
        <g opacity=".6">
          <use href="#skyline" transform="translate(-60 667) scale(1.5)" />
          <use href="#skyline" transform="translate(920 689) scale(1.45)" />
        </g>
        <path fill="url(#grass)" d="M0 645Q167 562 487 709T1400 603V850H0Z" />
        <path fill="url(#grass2)" d="M0 698Q135 596 471 781T1400 678V850H0Z" />
        <path fill="url(#grass)" d="M0 807Q102 695 637 838Q1220 803 1400 724V850H0Z" />
        <g fill="none" stroke="#fff6">
          {sequence(6, (i) => (
            <path key={i} d={`M0 ${733 + i * 6}Q280 565 795 846T1400 700`} />
          ))}
        </g>
      </svg>
    </div>
  )
}
function Dolphin() {
  return (
    <g transform="translate(620 16) scale(.86)">
      <defs>
        <Gradient
          id="back"
          colors={['#efffff', '#74e7ff', '#239de1', '#0570bd', '#0757a1', '#61d7eb']}
        />
        <Gradient id="belly" colors={['#c4eeff', '#ffffff', '#a3e6fb', '#40b7ec']} />
        <Gradient id="fin" colors={['#9afaff', '#138be7', '#0053a1', '#59d2fa']} />
      </defs>
      <path
        fill="url(#fin)"
        stroke="#1778ad"
        d="M129 43Q152 3 208 9Q177 22 188 56Z M102 94Q74 132 42 122Q63 113 68 91Z"
      />
      <path
        fill="url(#back)"
        stroke="#e0ffff"
        strokeWidth="1.5"
        d="M-9 86C-23 82 -26 72 -12 72L18 71C38 33 81 25 126 29C210 32 258 93 287 143Q312 125 343 137Q316 143 296 161Q289 185 258 194Q264 167 276 153C229 106 182 94 122 101Q72 117 24 93L-9 91Z"
      />
      <path
        fill="url(#belly)"
        d="M-17 84Q8 92 55 82Q77 94 128 83Q206 69 278 153Q228 91 130 101Q76 120 22 94Q-18 95 -17 84Z"
      />
      <path
        d="M-15 83Q14 92 52 81"
        fill="none"
        stroke="#055883"
        strokeWidth="2.3"
        strokeLinecap="round"
      />
      <path fill="url(#shine)" d="M28 67Q63 15 155 36Q196 45 213 67Q118 40 28 67Z" />
      <path fill="none" stroke="#fff" strokeWidth="2" d="M45 52Q75 24 145 34" />
      <path fill="url(#fin)" d="M107 92Q148 77 202 143Q136 134 107 92Z" />
      <path d="M111 91Q151 86 195 139" stroke="#a5ffff" fill="none" strokeWidth="2" />
      <ellipse cx="57" cy="68" rx="8.5" ry="9" fill="#f5ffff" />
      <circle cx="56" cy="67" r="7" fill="#00284a" />
      <circle cx="54" cy="65" r="2.8" fill="white" />
      <ellipse cx="27" cy="69" rx="5" ry="2" fill="#1b6098" />
    </g>
  )
}
// Saying hello to the dolphin (clicking it) makes it hop. Five hellos unlock an achievement.
function useHello() {
  const count = useRef(0)
  return (e) => {
    const g = e.currentTarget
    g.classList.remove('hop')
    void g.getBBox()
    g.classList.add('hop')
    if (++count.current === 5) unlock('dolphin')
  }
}
export function Lagoon() {
  const hello = useHello()
  return (
    <svg
      className="panorama"
      viewBox="0 0 1180 225"
      preserveAspectRatio="xMaxYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="fade">
          <stop stopColor="var(--mist)" />
          <stop offset=".39" stopColor="var(--mist)" stopOpacity=".95" />
          <stop offset=".65" stopColor="var(--mist)" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="aqua" x2="0" y2="1">
          <stop stopColor="var(--sky)" />
          <stop offset=".72" stopColor="var(--horizon)" />
          <stop offset="1" stopColor="#fcffff" />
        </linearGradient>
        <g id="spark" fill="white">
          <path d="M0 -13Q1 -1 12 0Q1 1 0 13Q-1 1 -12 0Q-1 -1 0 -13Z" />
        </g>
      </defs>
      <rect width="1180" height="175" fill="url(#aqua)" />
      <g opacity=".3" fill="white">
        {sequence(13, (i) => (
          <path key={i} transform={`translate(1006 34) rotate(${i * 28})`} d="M0 0L-31 480H18Z" />
        ))}
      </g>
      <circle cx="1006" cy="34" r="127" fill="url(#sun)" />
      <g opacity=".87">
        <use href="#cumulus" transform="translate(410 52) scale(.8)" />
        <use href="#cumulus" transform="translate(804 50) scale(.85)" />
        <use href="#cumulus" transform="translate(972 0) scale(1.12)" />
      </g>
      <use href="#skyline" opacity=".7" transform="translate(451 167) scale(.64)" />
      <use href="#skyline" opacity=".7" transform="translate(880 164) scale(.53)" />
      <path fill="url(#grass)" d="M0 129 Q280 54 560 136Q645 175 790 157T1180 133V189H0Z" />
      <rect y="162" width="1180" height="66" fill="url(#sea)" />
      <g fill="#fff" opacity=".57">
        {sequence(105, (i) => (
          <ellipse
            key={i}
            cx={404 + ((i * 167) % 770)}
            cy={164 + ((i * i * 13) % 62)}
            rx={3 + (i % 21)}
            ry={0.35 + (i % 4) * 0.19}
          />
        ))}
      </g>
      <path fill="#fffad2" d="M956 173Q1060 130 1180 130V180Z" />
      <path fill="url(#grass)" d="M975 167Q1085 129 1180 114V165Z" />
      <use href="#palm" transform="translate(1096 150) scale(-.77 .78)" />
      <use href="#palm" transform="translate(1123 148) scale(.66)" />
      <g fill="none" stroke="white" opacity=".54">
        <path strokeWidth="2" d="M380 157Q707 -56 943 54T1232 -14" />
        <path d="M350 141Q669 -30 931 58T1225 0" />
      </g>
      <g className="dolphin-hit" onClick={hello}>
        <Dolphin />
      </g>
      <g fill="none" stroke="#fff">
        <ellipse cx="873" cy="186" rx="112" ry="9" opacity=".7" />
        <ellipse cx="873" cy="186" rx="84" ry="5" strokeWidth="3" />
        {sequence(28, (i) => (
          <path
            key={i}
            opacity={0.38 + (i % 6) * 0.1}
            strokeWidth={1 + (i % 3)}
            d={`M${859 + (i % 12)} 185q${i % 2 ? -1 : 1} ${-15 - (i % 7) * 6} ${(i % 2 ? -1 : 1) * ((i * 31) % 96)} ${-5 - ((i * 13) % 42)}`}
          />
        ))}
      </g>
      {sequence(57, (i) => (
        <circle
          key={i}
          cx={768 + ((i * 67) % 209)}
          cy={116 + ((i * i * 7) % 73)}
          r={(i % 4) + 0.6}
          fill="url(#shine)"
          stroke="white"
          strokeWidth=".7"
        />
      ))}
      {[
        [576, 50, 26],
        [534, 116, 10],
        [560, 94, 6],
        [901, 35, 14],
        [930, 62, 7],
        [972, 97, 23],
        [711, 153, 15],
        [641, 126, 8],
        [1144, 194, 20],
      ].map(([x, y, r]) => (
        <g key={x}>
          <circle cx={x} cy={y} r={r} fill="#b2fcff30" stroke="white" strokeWidth="1.2" />
          <ellipse cx={x} cy={y - r * 0.48} rx={r * 0.69} ry={r * 0.37} fill="url(#shine)" />
          <path
            d={`M${x - r * 0.8} ${y + r * 0.38}q${r * 0.65} ${r * 0.92} ${r * 1.48} 0`}
            stroke="#f5d6ff"
            fill="none"
            strokeWidth="2"
          />
        </g>
      ))}
      {[
        [566, 29],
        [699, 45],
        [774, 134],
        [945, 182],
        [1146, 67],
        [650, 195],
        [1002, 97],
        [850, 24],
        [536, 144],
      ].map(([x, y]) => (
        <use key={x} href="#spark" x={x} y={y} />
      ))}
      <rect width="1180" height="225" fill="url(#fade)" />
    </svg>
  )
}
