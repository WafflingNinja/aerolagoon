# Frutiger Aero design system

## Tokens
| Token | Day | Sunset |
|---|---|---|
| sky top | #1E90FF | #6a3d9a |
| sky bottom | #7FD4FF | #ff9a56 |
| glass | rgba(255,255,255,.55) | rgba(30,45,100,.55) |
| text | #0b2a4a | #fff6ee |
| accent | #19b5fe | #ff7eb3 |

Font: "Segoe UI", Frutiger, "Trebuchet MS", Verdana, sans-serif. Radius 12 to 18px.

## Components
- Window: glossy title bar, icon, minimise, maximise, close (close only on dismissible widgets).
- Gel button: aqua, lime, cyan, orange, white; hover, pressed, focus, disabled, loading.
- Panel levels: window, widget, post, modal, toast.

## Art
Original inline SVG only: dolphin, goldfish, clownfish, clover, palm leaf, star, heart, droplets, bubbles, ringed globe, buddy, speech bubble, CD and note, four-colour flag. Do not copy Microsoft logos or assets.

## Motion
Transform and opacity only. Honour `prefers-reduced-motion`. Sound off by default.

## Retro layer (`src/styles/retro.css`, `src/components/Retro.jsx`)
- Cursors: glossy aqua arrow, green link arrow with a bubble, and an I-beam (`src/assets/cursors`). Only for a mouse (`hover: hover` and `pointer: fine`).
- Bubble trail: up to 14 small bubbles drift up from the mouse pointer. Mouse only, off with reduced motion.
- Messenger: the activity popup is an MSN-style toast in the bottom right, with a "has just signed in" toast after logging in. "Online now" is a collapsible buddy list.
- Emoticons: `:) :D ;) :P :( :O 8) <3` and their `-` variants become icons in posts, shouts and private messages (`src/lib/emoticons.js`, `src/assets/emoticons`). Code spans and link text stay as typed.
- Ticker: real latest thread titles scroll under the header and pause on hover or focus. With reduced motion it is a static, scrollable strip.
- "NEW!" starburst on threads started in the last 24 hours. "Unread" marks threads with posts you have not read.
- WordArt gradient on the site name, aqua (Day) and pink-gold (Sunset) text selection, and glossy scrollbars.
- Footer: 88×31 badges and a "Back to top" button.
- Splash: "Connecting to the lagoon…" for about 1.5 seconds on the first visit of a browser session. Any click or key skips it. Never shown with reduced motion.
- Favicon: the ringed globe (`public/favicon.svg`).

To turn an effect off, remove its component from `src/main.jsx` (`Splash`, `Trail`, `Ticker`) or its rules from `retro.css`.

## Lagoon Radio (`src/components/Radio.jsx`, `src/lib/playlist.js`)
A media player window at the top of the right sidebar. It plays one YouTube compilation and treats each of its 41 chapters as a song: title, artist, progress, previous, play or pause, next, volume and a song list. It keeps playing across pages and loops back to the first song at the end.

- Nothing loads from YouTube until someone presses play. It uses the privacy-enhanced `youtube-nocookie.com` player, allowed by `frame-src` in the CSP.
- The page controls the player with YouTube's embed messages, so no YouTube script runs in the site's own pages.
- YouTube's terms require the player to stay visible and at least 200 px tall, so the video area is always shown and the window has no minimise button.
- The last song and volume are kept in `localStorage` under `lagoon-radio`.
- To change the music, edit `VIDEO`, `VIDEO_LENGTH` and `TRACKS` in `src/lib/playlist.js`. The times are the chapter starts from YouTube.
