import React, { useEffect, useRef, useState } from 'react'
import { CAPTCHA_KEY, loadCaptcha, trackCaptcha } from '../lib/captcha'
// Shows the Turnstile check inside a form. Turnstile adds the hidden cf-turnstile-response field.
export function Captcha() {
  const box = useRef(),
    [failed, fail] = useState(false)
  useEffect(() => {
    if (!CAPTCHA_KEY) return
    let id,
      gone = false
    loadCaptcha()
      .then((turnstile) => {
        if (gone || !box.current) return
        id = turnstile.render(box.current, { sitekey: CAPTCHA_KEY, theme: 'light' })
        trackCaptcha(id, true)
      })
      .catch(() => fail(true))
    return () => {
      gone = true
      if (id === undefined) return
      trackCaptcha(id, false)
      window.turnstile?.remove(id)
    }
  }, [])
  if (!CAPTCHA_KEY) return null
  return failed ? (
    <p className="error">
      The security check could not load. Check your connection, or allow challenges.cloudflare.com
      in your blocker, then reload the page.
    </p>
  ) : (
    <div className="captcha" ref={box} />
  )
}
