// Who runs the site. Set these as build variables (see docs/SETUP.md). They are
// public by design: the legal pages print them so members know who to contact.
export const operator = {
  name: import.meta.env.VITE_OPERATOR_NAME?.trim() || 'The AeroLagoon operator',
  email: import.meta.env.VITE_CONTACT_EMAIL?.trim() || '',
}
// Bump this whenever the Terms or Privacy Policy change in a way members must accept.
export const LEGAL_VERSION = '2026-12-13'
export const LEGAL_DATE = 'December 13, 2026'
export const MIN_AGE = 16
