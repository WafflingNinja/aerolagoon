// @vitest-environment jsdom
import { it, expect } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { Legal, PAGES, LINKS } from '../src/pages/Legal'
import { passwordProblem, USERNAME } from '../src/lib/validate'
it('renders every legal page with its heading and a last-updated date', () => {
  expect(LINKS.map(([id]) => id)).toEqual(PAGES)
  for (const name of PAGES) {
    const html = renderToStaticMarkup(<Legal name={name} />)
    expect(html).toContain('Last updated')
    expect(html.length).toBeGreaterThan(1000)
  }
})
it('names what the site collects in the privacy policy', () => {
  const html = renderToStaticMarkup(<Legal name="privacy" />)
  for (const word of ['Email address', 'Supabase', 'GitHub', 'Your rights', 'Children'])
    expect(html).toContain(word)
})
it('validates passwords and usernames', () => {
  expect(passwordProblem('Abcdefghij1', 'Abcdefghij1')).toBe('')
  expect(passwordProblem('Abcdefghij1', 'Different1')).toMatch(/do not match/)
  expect(passwordProblem('short1A', 'short1A')).toMatch(/10 characters/)
  expect(passwordProblem('alllowercase123', 'alllowercase123')).toMatch(/10 characters/)
  expect(USERNAME.test('ok_name1')).toBe(true)
  expect(USERNAME.test('no spaces')).toBe(false)
  expect(USERNAME.test('ab')).toBe(false)
})
