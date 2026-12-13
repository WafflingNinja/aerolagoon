export const USERNAME = /^[A-Za-z0-9_]{3,24}$/
export const PASSWORD = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{10,}$/
export const PASSWORD_HELP =
  'Use at least 10 characters with upper and lower case letters and a number.'
// Returns an error message, or '' when the password is acceptable.
export function passwordProblem(password, confirm) {
  if (password !== confirm) return 'Passwords do not match.'
  if (!PASSWORD.test(password)) return PASSWORD_HELP
  return ''
}
