import { db, get } from './client'
export const watchAuth = (fn) => {
  const { data } = db.auth.onAuthStateChange((_, s) => fn(s?.user?.id || null))
  return () => data.subscription.unsubscribe()
}
export const prefs = (args) => get(db.rpc('preferences', args))
export const account = async (id) => {
  const [profile, settings] = await Promise.all([
    get(db.from('members').select().eq('id', id).single()),
    get(db.from('user_settings').select().eq('user_id', id).single()),
  ])
  return { ...profile, settings }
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
export async function authenticate({ username, email, password, confirm, remember }, register) {
  localStorage.remember = remember ? 'yes' : 'no'
  username = username.trim()
  if (register) {
    if (password !== confirm) throw Error('Passwords do not match.')
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{10,}$/.test(password))
      throw Error('Use at least 10 characters with upper and lower case letters and a number.')
    const { data, error } = await db.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { username }, emailRedirectTo: location.origin + location.pathname },
    })
    if (error)
      throw Error(
        error.status === 429
          ? 'Registration is rate limited. Try again later.'
          : 'Check your email address or choose a different username.',
      )
    if (!data.session)
      return 'Check your inbox to confirm your email. If you already have an account, log in.'
  } else {
    const denied = () => Error('Login failed. Check your details and confirm your email.')
    if (username.includes('@')) {
      const { error } = await db.auth.signInWithPassword({ email: username, password })
      if (error) throw denied()
    } else {
      const { data, error } = __LOCAL_AUTH__
        ? {
            data: await fetch(import.meta.env.BASE_URL + 'api/username-login', {
              method: 'POST',
              body: JSON.stringify({ username, password }),
            }).then((r) => r.json()),
          }
        : await db.functions.invoke('username-login', { body: { username, password } })
      if (error || !data?.access_token) throw denied()
      if ((await db.auth.setSession(data)).error) throw denied()
    }
  }
}
export async function logout() {
  await prefs({ p_online: false }).catch(() => {})
  await get(db.auth.signOut({ scope: 'local' }))
}
