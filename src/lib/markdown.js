import MarkdownIt from 'markdown-it'
import DOMPurify from 'dompurify'
const md = new MarkdownIt({ html: false, breaks: true })
md.validateLink = (value) => {
  try {
    return /^https?:\/\//i.test(value) && !!new URL(value).hostname
  } catch {
    return false
  }
}
md.renderer.rules.s_open = () => '<u>'
md.renderer.rules.s_close = () => '</u>'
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
      'img',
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
    ],
    ALLOWED_ATTR: ['href', 'src', 'alt', 'title'],
    ALLOWED_URI_REGEXP: /^https?:\/\//i,
  })
}
