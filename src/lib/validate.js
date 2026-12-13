export const USERNAME = /^[A-Za-z0-9_]{3,24}$/
// Names that would look official or automated. The database enforces the same rule.
export const RESERVED = /(aerolagoon|lagoon_?team|bot_?[0-9]*$)/i
export const PASSWORD = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{10,}$/
export const PASSWORD_HELP =
  'Use at least 10 characters with upper and lower case letters and a number.'
// Returns an error message, or '' when the password is acceptable.
export function passwordProblem(password, confirm) {
  if (password !== confirm) return 'Passwords do not match.'
  if (!PASSWORD.test(password)) return PASSWORD_HELP
  return ''
}
