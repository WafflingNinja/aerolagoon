// Ban lengths offered to moderators. Values are seconds, or a keyword.
export const BAN_LENGTHS = [
  ['3600', '1 hour'],
  ['86400', '1 day'],
  ['259200', '3 days'],
  ['604800', '1 week'],
  ['2592000', '30 days'],
  ['permanent', 'Permanent'],
  ['custom', 'Until a date I choose'],
]
// Returns the ISO end time for moderate('ban'), or null for a permanent ban.
export function banEnd(length, custom, now = Date.now()) {
  if (length === 'permanent') return null
  if (length === 'custom') {
    const end = new Date(custom)
    if (isNaN(end)) throw Error('Choose when the ban ends.')
    if (end.getTime() <= now) throw Error('Choose an end time in the future.')
    return end.toISOString()
  }
  const seconds = Number(length)
  if (!seconds) throw Error('Choose how long the ban lasts.')
  return new Date(now + seconds * 1000).toISOString()
}
// The line a banned member sees, or null when there is no ban in force.
export function banStatus(ban, now = Date.now()) {
  if (!ban) return null
  if (!ban.expires_at) return 'Your account is banned permanently.'
  const end = new Date(ban.expires_at)
  if (end.getTime() <= now) return null
  return 'Your account is suspended until ' + end.toLocaleString() + '.'
}
