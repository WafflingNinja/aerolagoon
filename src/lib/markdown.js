import MarkdownIt from 'markdown-it'
import DOMPurify from 'dompurify'
import { splitEmoticons } from './emoticons'
const md = new MarkdownIt({ html: false, breaks: true })
// Links to pages of this site are written as #board/3 or #thread/12. Nothing else may follow the
// hash. They render as the page's real address, such as /aerolagoon/board/3.
const ROUTE = /^#[a-z]+(\/[A-Za-z0-9_-]+)?$/
md.validateLink = (value) => {
  if (ROUTE.test(value)) return true
  try {
    return /^https?:\/\//i.test(value) && !!new URL(value).hostname
  } catch {
    return false
  }
}
// Images from other sites are shown as links, never loaded on their own. An outside image would
// tell its host the IP address and browser of everyone who read the post (a tracking pixel).
md.renderer.rules.image = (tokens, i) => {
  const token = tokens[i],
    src = md.utils.escapeHtml(token.attrGet('src') || ''),
    alt = md.utils.escapeHtml(token.content.trim() || 'picture')
  return `<a href="${src}" title="Opens an image from another site">Image: ${alt}</a>`
}
const link =
  md.renderer.rules.link_open ||
  ((tokens, i, options, env, self) => self.renderToken(tokens, i, options))
md.renderer.rules.link_open = (tokens, i, ...rest) => {
  const href = tokens[i].attrGet('href')
  if (ROUTE.test(href)) tokens[i].attrSet('href', import.meta.env.BASE_URL + href.slice(1))
  return link(tokens, i, ...rest)
}
md.renderer.rules.s_open = () => '<u>'
md.renderer.rules.s_close = () => '</u>'
// Turn emoticon codes in plain text into icons. Code spans and link text stay as typed.
md.core.ruler.push('emoticons', (state) => {
  for (const block of state.tokens) {
    if (block.type !== 'inline' || !block.children) continue
    let insideLink = 0
    block.children = block.children.flatMap((token) => {
      if (token.type === 'link_open') insideLink++
      if (token.type === 'link_close') insideLink--
      if (token.type !== 'text' || insideLink) return [token]
      return splitEmoticons(token.content).map((part) => {
        if (typeof part === 'string') {
          const text = new state.Token('text', '', 0)
          text.content = part
          return text
        }
        const icon = new state.Token('html_inline', '', 0)
        const code = md.utils.escapeHtml(part.code)
        icon.content = `<span class="emo emo-${part.name}" role="img" aria-label="${part.label}" title="${code}">${code}</span>`
        return icon
      })
    })
  }
})
// Only the emoticon markup above may carry a class or role.
DOMPurify.addHook('uponSanitizeAttribute', (node, data) => {
  if (data.attrName === 'class' && !/^emo emo-[a-z]+$/.test(data.attrValue)) data.keepAttr = false
  if (data.attrName === 'role' && data.attrValue !== 'img') data.keepAttr = false
})
// Outside links over HTTP(S), or the address of a page of this site made from a route above.
const SAFE_URI = new RegExp(
  '^(https?://|' +
    import.meta.env.BASE_URL.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') +
    '[a-z]+(/[A-Za-z0-9_-]+)?$)',
  'i',
)
export function markdown(text) {
  return DOMPurify.sanitize(md.render(text), {
    ALLOWED_TAGS: [
      'p',
      'br',
      'ul',
      'li',
      'ol',
      'strong',
      'em',
      'u',
      'a',
      'blockquote',
      'pre',
      'code',
      'hr',
      'h1',
      'h2',
      'h3',
      'h4',
      'h5',
      'h6',
      'span',
    ],
    ALLOWED_ATTR: ['href', 'title', 'class', 'role', 'aria-label'],
    ALLOWED_URI_REGEXP: SAFE_URI,
  })
}
