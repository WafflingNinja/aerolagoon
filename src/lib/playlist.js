// Lagoon Radio: one YouTube compilation, split into its chapters.
// Times are the chapter starts shown on YouTube, in seconds.
export const VIDEO = 'Cz2YCRmDOFk'
export const VIDEO_LENGTH = 5896 // 1:38:16
const at = (time) => time.split(':').reduce((total, part) => total * 60 + Number(part), 0)
export const TRACKS = [
  ['0:00', 'LEASE', 'Takeshi Abo'],
  ['1:43', 'New Look (Wii U Mii Maker Lofi Mix)', 'Secret Potion'],
  ['4:26', 'Wii Party (Main Menu)', ''],
  ['6:58', '2008 Toyota Corolla', '2003 Toyota Corolla'],
  ['14:44', 'Dire, Dire Docks', 'Qumu'],
  ['17:55', 'Flim', 'Aphex Twin'],
  ['20:52', 'Identification', 'Infinity Frequencies'],
  ['22:45', 'Sweet Sandy Coast', 'SupaBubba'],
  ['24:22', '波', 'Webinar'],
  ['27:25', 'SHIBUYA', 'Takeshi Abo'],
  ['30:08', 'Butterflies', 'Tsundere Twintails'],
  ['32:55', "mermaid's cave", 'Atenib'],
  ['35:29', 'Bliss Boutique', 'Xploshi'],
  ['37:18', 'テレビステーション / TV Station', 'Soichi Terada'],
  ['39:12', 'Demo Booth', 'Xploshi'],
  ['41:31', '0369', 'koronba'],
  ['45:31', 'Simpler Times', 'Koday Jackson'],
  ['48:08', 'fading', '.diedlonely'],
  ['49:48', 'Logging In', 'Xploshi'],
  ['51:37', 'School Rooftop (Bird Sounds)', 'Hisohkah'],
  ['53:03', 'LEASE', 'makruzyy'],
  ['54:50', 'Submarine Theme', 'ConcernedApe'],
  ['56:57', 'keep ahold of my eyes', 'overscorn'],
  ['1:01:21', 'Customize', 'Xploshi'],
  ['1:03:38', "Tomorrow's Problems, Today", 'Esselfortium'],
  ['1:05:29', 'without you', 'vivivivivi'],
  ['1:06:39', 'ufo shopping', 'tomcbumpz'],
  ['1:07:40', 'Plaza', 'Xploshi'],
  ['1:09:46', 'Spring colors', 'Takeshi Abo'],
  ['1:12:21', 'Lotus Waters', 'Opunkt'],
  ['1:14:01', 'WINDOWS 95', 'Che Mac'],
  ['1:17:46', 'my thoughts are stored on a USB drive', 'overscorn'],
  ['1:20:27', 'Qualle', 'Takeshi Abo'],
  ['1:22:36', 'the forbidden dungeon of innumerable doohickeys', 'dreamcorp.'],
  ['1:24:07', 'Helvetica Aqua Aero', 'temcandoanything'],
  ['1:26:23', 'Morning Alarm', 'Tsundere Twintails'],
  ['1:27:15', '2004 Ur Mall (Demo)', 'zan'],
  ['1:28:40', 'nostalgic breakdown', 'overscorn'],
  ['1:31:45', 'Mesosphere', 'Xploshi'],
  ['1:33:51', 'aquatic ambiance', 'Scizzie'],
  ['1:35:55', 'SABBATH', '川越 好博'],
].map(([time, title, artist], i, all) => ({
  start: at(time),
  end: all[i + 1] ? at(all[i + 1][0]) : VIDEO_LENGTH,
  title,
  artist,
}))
// The track playing at a moment of the video.
export function trackAt(seconds) {
  const i = TRACKS.findLastIndex((t) => t.start <= seconds)
  return Math.max(0, i)
}
export const clock = (seconds) => {
  const s = Math.max(0, Math.floor(seconds))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}
