// Optional donations to the person who runs the site. Set VITE_DONATE_URL to a page on any
// donation platform (Ko-fi, Buy Me a Coffee, Liberapay, PayPal.me, GitHub Sponsors and so on).
// Without it, or with anything that is not an https address, the site shows no donation links.
// Payment happens entirely on that platform: this site never sees card or bank details.
export function donateLink(raw) {
  try {
    const url = new URL(String(raw || '').trim())
    if (url.protocol !== 'https:' || url.username || url.password) return null
    return { url: url.href, host: url.hostname.replace(/^www\./, '') }
  } catch {
    return null
  }
}
export const DONATE = donateLink(import.meta.env.VITE_DONATE_URL)
