// Optional donations to the person who runs the site. Set VITE_DONATE_URL to a page on any
// donation platform (Ko-fi, Buy Me a Coffee, Liberapay, PayPal.me, GitHub Sponsors and so on).
// Without it, or with anything that is not an https address, the site shows no donation links.
// Payment happens entirely on that platform: this site never sees card or bank details.
// VITE_BITCOIN_ADDRESS adds (or alone switches on) a Bitcoin address that visitors can copy.
// Either one, both, or neither may be set.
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
// Mainnet addresses only: bech32 and bech32m (bc1...), P2PKH (1...) and P2SH (3...). This is a
// format check, not a checksum check, so the owner must still copy the address exactly.
export function bitcoinAddress(raw) {
  const value = String(raw || '').trim()
  return /^bc1[ac-hj-np-z02-9]{11,71}$/.test(value) ||
    /^[13][a-km-zA-HJ-NP-Z1-9]{25,34}$/.test(value)
    ? value
    : ''
}
export const BITCOIN = bitcoinAddress(import.meta.env.VITE_BITCOIN_ADDRESS)
