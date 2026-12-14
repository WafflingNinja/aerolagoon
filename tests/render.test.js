// @vitest-environment jsdom
import { it, expect } from 'vitest'
import { markdown } from '../src/lib/markdown'
it('renders raw HTML as text and only accepts absolute web links', () => {
  const div = document.createElement('div')
  div.innerHTML = markdown(
    '<script>alert(1)</script><img src=x onerror=alert(1)>\n[go](javascript:alert(1)) ![bad](data:text/html,abc) [local](//bad) [ok](https://example.org/)',
  )
  expect(div.textContent).toContain('<script>')
  expect(div.querySelectorAll('script,img,[onerror]')).toHaveLength(0)
  expect([...div.querySelectorAll('a')].map((a) => a.href)).toEqual(['https://example.org/'])
})
it('turns links to pages of this site into addresses and drops other fragments', () => {
  const div = document.createElement('div')
  div.innerHTML = markdown(
    '[board](#board/3) [rules](#rules) [bad](#board/3?x=1) [worse](#javascript:alert(1)) [two](#a/b/c)',
  )
  expect([...div.querySelectorAll('a')].map((a) => a.getAttribute('href'))).toEqual([
    import.meta.env.BASE_URL + 'board/3',
    import.meta.env.BASE_URL + 'rules',
  ])
})
it('shows outside images as links so they are never loaded automatically', () => {
  const div = document.createElement('div')
  div.innerHTML = markdown(
    '![a "cat"](https://example.org/pixel.gif) ![](https://example.org/x.png)',
  )
  expect(div.querySelectorAll('img')).toHaveLength(0)
  expect([...div.querySelectorAll('a')].map((a) => [a.href, a.textContent])).toEqual([
    ['https://example.org/pixel.gif', 'Image: a "cat"'],
    ['https://example.org/x.png', 'Image: picture'],
  ])
})
