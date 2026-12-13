// Classic MSN-style text emoticons. Each code becomes an icon in posts, shouts and messages.
export const EMOTICONS = [
  { name: 'smile', label: 'smile', codes: [':)', ':-)'] },
  { name: 'grin', label: 'big grin', codes: [':D', ':-D'] },
  { name: 'wink', label: 'wink', codes: [';)', ';-)'] },
  { name: 'tongue', label: 'tongue out', codes: [':P', ':-P', ':p', ':-p'] },
  { name: 'sad', label: 'sad', codes: [':(', ':-('] },
  { name: 'surprised', label: 'surprised', codes: [':O', ':-O', ':o', ':-o'] },
  { name: 'cool', label: 'cool', codes: ['8)', '8-)', '(H)', '(h)'] },
  { name: 'heart', label: 'heart', codes: ['<3', '(L)', '(l)'] },
]
const byCode = new Map(EMOTICONS.flatMap((e) => e.codes.map((code) => [code, e])))
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
// A code only counts when it stands alone: after a space or the start, before a space,
// punctuation or the end. This keeps "http://", "a:b" and "(hello)" untouched.
const pattern = new RegExp(
  `(^|\\s)(${[...byCode.keys()]
    .sort((a, b) => b.length - a.length)
    .map(escape)
    .join('|')})(?=$|[\\s.,!?])`,
  'g',
)
// Returns plain strings and { name, label, code } objects, in order.
export function splitEmoticons(text) {
  const parts = []
  let last = 0
  for (const match of text.matchAll(pattern)) {
    const start = match.index + match[1].length
    if (start > last) parts.push(text.slice(last, start))
    parts.push({ ...byCode.get(match[2]), code: match[2] })
    last = start + match[2].length
  }
  if (last < text.length) parts.push(text.slice(last))
  return parts
}
