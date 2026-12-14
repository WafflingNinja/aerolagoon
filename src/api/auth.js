import { db, get } from './client'
import { passwordProblem, USERNAME, RESERVED } from '../lib/validate'
import { captchaToken, resetCaptcha } from '../lib/captcha'
import { LEGAL_VERSION, MIN_AGE } from '../legal/operator'
// Email links return to the home page, the one address the Auth settings allow.
const home = () => location.origin + import.meta.env.BASE_URL
// Set after a successful sign-in in this tab, so the app can greet the member once.
let welcome = false
export const takeWelcome = () => {
  const value = welcome
  welcome = false
  return value
}
export const watchAuth = (fn, recovery) => {
  const { data } = db.auth.onAuthStateChange((event, s) => {
    if (event === 'PASSWORD_RECOVERY') recovery?.()
    fn(s?.user?.id || null)
  })
  return () => data.subscription.unsubscribe()
}
export const prefs = (args) => get(db.rpc('preferences', args))
// Stores the member's Customize choices. The database checks every value again.
export const saveLook = (look) => get(db.rpc('save_look', { p_look: look }))
export const account = async (id) => {
  const [profile, settings, ban] = await Promise.all([
    get(db.from('members').select().eq('id', id).single()),
    get(db.from('user_settings').select().eq('user_id', id).single()),
    get(db.from('bans').select('reason,expires_at').eq('user_id', id).maybeSingle()),
  ])
  return { ...profile, settings, ban }
}
export const members = (id, page) =>
  id
    ? get(db.from('members').select().eq('id', id).maybeSingle())
    : get(
        db
          .from('members')
          .select()
          .order('username')
          .range(20 * (page - 1), 20 * page),
      )
export async function saveProfile({ avatar, bio, signature, status }) {
  await get(db.rpc('edit_profile', { p_avatar: avatar, p_bio: bio, p_signature: signature }))
  await prefs({ p_status: status })
}
// No HTTP status means the request never reached the server. Gateway errors mean it is down.
const offline = (error) => !error.status || [502, 503, 504].includes(error.status)
const NETWORK = 'Could not reach the server. Check your connection and try again in a moment.'
const BUSY = 'Too many attempts right now. Wait a few minutes and try again.'
function signupError(error) {
  if (offline(error)) return NETWORK
  if (error.status === 429 || error.code?.startsWith('over_')) return BUSY
  if (error.code === 'weak_password')
    return 'That password is too easy to guess. Choose a longer, less common one.'
  if (error.code === 'signup_disabled') return 'Registration is closed right now.'
  if (['validation_failed', 'email_address_invalid'].includes(error.code))
    return 'Enter a valid email address.'
  if (['email_exists', 'user_already_exists'].includes(error.code))
    return 'An account with this email already exists. Log in or reset your password.'
  // The signup trigger fails when the username is taken, so this is the common cause.
  return 'That username is already taken or not allowed. Try a different one.'
}
export async function authenticate(form, register) {
  try {
    return await signIn(form, register)
  } finally {
    resetCaptcha()
  }
}
async function signIn(form, register) {
  const { password, confirm, remember, age, terms } = form,
    username = form.username.trim()
  if (register) {
    if (!USERNAME.test(username)) throw Error('Usernames use 3–24 letters, numbers or underscores.')
    if (RESERVED.test(username))
      throw Error(
        'That name is reserved for official or bot accounts. Names cannot contain "AeroLagoon" or end in "bot".',
      )
    const problem = passwordProblem(password, confirm)
    if (problem) throw Error(problem)
    if (!age) throw Error(`You must be at least ${MIN_AGE} years old to register.`)
    if (!terms) throw Error('Accept the Terms of Service and Privacy Policy to register.')
    const captcha = captchaToken(form)
    localStorage.setItem('remember', remember ? 'yes' : 'no')
    const { data, error } = await db.auth.signUp({
      email: form.email.trim(),
      password,
      options: {
        data: {
          username,
          terms_version: LEGAL_VERSION,
          terms_accepted_at: new Date().toISOString(),
        },
        emailRedirectTo: home(),
        captchaToken: captcha,
      },
    })
    if (error) throw Error(signupError(error))
    if (!data.session)
      return {
        notice:
          'Almost done! Open the confirmation email we sent and follow its link, then log in. Check your spam folder if it does not arrive.',
      }
    welcome = true
    return
  }
  const captcha = captchaToken(form)
  const previous = localStorage.getItem('remember')
  localStorage.setItem('remember', remember ? 'yes' : 'no')
  try {
    const denied = () => Error('Login failed. Check your details and confirm your email.')
    if (username.includes('@')) {
      const { error } = await db.auth.signInWithPassword({
        email: username,
        password,
        options: { captchaToken: captcha },
      })
      if (error) {
        if (offline(error)) throw Error(NETWORK)
        if (error.status === 429) throw Error(BUSY)
        if (error.code === 'email_not_confirmed')
          throw Error('Confirm your email address first. Check your inbox for our message.')
        throw denied()
      }
    } else {
      const { data, error } = __LOCAL_AUTH__
        ? {
            data: await fetch(import.meta.env.BASE_URL + 'api/username-login', {
              method: 'POST',
              body: JSON.stringify({ username, password, captcha }),
            }).then((r) => r.json()),
          }
        : await db.functions.invoke('username-login', { body: { username, password, captcha } })
      if (error?.name === 'FunctionsFetchError') throw Error(NETWORK)
      if (error?.context?.status === 429 || data?.error === 'Too many attempts') throw Error(BUSY)
      if (error || !data?.access_token) throw denied()
      if ((await db.auth.setSession(data)).error) throw denied()
    }
    welcome = true
  } catch (error) {
    // A failed attempt must not change where the next session is stored.
    if (previous === null) localStorage.removeItem('remember')
    else localStorage.setItem('remember', previous)
    throw error
  }
}
export async function requestReset(form) {
  let result
  try {
    result = await sendReset(form)
  } finally {
    resetCaptcha()
  }
  return result
}
async function sendReset(form) {
  const { error } = await db.auth.resetPasswordForEmail(form.email.trim(), {
    redirectTo: home(),
    captchaToken: captchaToken(form),
  })
  if (error)
    throw Error(
      offline(error)
        ? NETWORK
        : error.status === 429
          ? BUSY
          : 'Could not send the email. Check the address and try again.',
    )
  return {
    notice:
      'If an account uses that address, a reset link is on its way. It expires after a short time.',
  }
}
export async function setNewPassword({ password, confirm }) {
  const problem = passwordProblem(password, confirm)
  if (problem) throw Error(problem)
  const { error } = await db.auth.updateUser({ password })
  if (error)
    throw Error(
      error.code === 'same_password'
        ? 'Choose a password you have not used before.'
        : error.code === 'weak_password'
          ? 'That password is too easy to guess. Choose a longer, less common one.'
          : 'Could not change the password. Request a new reset link and try again.',
    )
}
export async function logout() {
  await prefs({ p_online: false }).catch(() => {})
  await get(db.auth.signOut({ scope: 'local' }))
}
