// @vitest-environment jsdom
import { it, expect } from 'vitest'
import { splitEmoticons } from '../src/lib/emoticons'
import { markdown } from '../src/lib/markdown'
it('finds standalone emoticon codes only', () => {
  expect(splitEmoticons('hi :) and <3!')).toEqual([
    'hi ',
    { name: 'smile', label: 'smile', codes: [':)', ':-)'], code: ':)' },
    ' and ',
    { name: 'heart', label: 'heart', codes: ['<3', '(L)', '(l)'], code: '<3' },
    '!',
  ])
  for (const text of ['http://a.b', 'a:)', '(hello)', 'x;)y', 'ratio 1:D2'])
    expect(splitEmoticons(text)).toEqual([text])
})
it('renders emoticons in posts but not inside code, links or as injected markup', () => {
  const div = document.createElement('div')
  div.innerHTML = markdown('hello :D `:D` [;)](https://example.org/) <3')
  const icons = [...div.querySelectorAll('.emo')].map((e) => e.className)
  expect(icons).toEqual(['emo emo-grin', 'emo emo-heart'])
  expect(div.querySelector('code').textContent).toBe(':D')
  expect(div.querySelector('a').textContent).toBe(';)')
  div.innerHTML = markdown('<span class="emo emo-smile" role="button" onclick="x()">hi</span>')
  expect(div.querySelectorAll('span,[onclick],[role]')).toHaveLength(0)
})
