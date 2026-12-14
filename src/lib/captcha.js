// Cloudflare Turnstile. The site key is public by design, like the Supabase anon key.
// Without VITE_TURNSTILE_SITE_KEY the site shows no check and sends no token.
export const CAPTCHA_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY || ''
const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
const widgets = new Set()
let loading = null
export function loadCaptcha() {
  loading ||= new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = SCRIPT
    script.async = true
    script.onload = () => resolve(window.turnstile)
    script.onerror = () => {
      loading = null
      script.remove()
      reject(Error('The security check could not load.'))
    }
    document.head.append(script)
  })
  return loading
}
export const trackCaptcha = (id, on) => (on ? widgets.add(id) : widgets.delete(id))
// Tokens work once, so every attempt needs a fresh check.
export function resetCaptcha() {
  for (const id of widgets) window.turnstile?.reset(id)
}
// Reads the token Turnstile puts into the form, or explains what is missing.
export function captchaToken(form, key = CAPTCHA_KEY) {
  if (!key) return undefined
  const token = form['cf-turnstile-response']
  if (!token) throw Error('Complete the security check first.')
  return token
}
