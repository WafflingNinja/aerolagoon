// @vitest-environment jsdom
import { it, expect } from 'vitest'
import { markdown } from '../src/lib/markdown'
it('renders raw HTML as text and only accepts absolute web links and images', () => {
  const div = document.createElement('div')
  div.innerHTML = markdown(
    '<script>alert(1)</script><img src=x onerror=alert(1)>\n[go](javascript:alert(1)) ![bad](data:text/html,abc) [local](//bad) [ok](https://example.org/)',
  )
  expect(div.textContent).toContain('<script>')
  expect(div.querySelectorAll('script,img,[onerror]')).toHaveLength(0)
  expect([...div.querySelectorAll('a')].map((a) => a.href)).toEqual(['https://example.org/'])
})
it('keeps links to pages of this site and drops other fragments', () => {
  const div = document.createElement('div')
  div.innerHTML = markdown(
    '[board](#board/3) [rules](#rules) [bad](#board/3?x=1) [worse](#javascript:alert(1)) [two](#a/b/c)',
  )
  expect([...div.querySelectorAll('a')].map((a) => a.getAttribute('href'))).toEqual([
    '#board/3',
    '#rules',
  ])
})
