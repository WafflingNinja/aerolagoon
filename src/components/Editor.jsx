import React, { useRef, useState } from 'react'
import { Form } from './ui'
import { markdown } from '../lib/markdown'
export function Body({ text }) {
  return <div className="prose" dangerouslySetInnerHTML={{ __html: markdown(text) }} />
}
export function Editor({ submit, initial = '', discussion, quote, label }) {
  const [body, set] = useState(initial),
    [preview, toggle] = useState(false),
    area = useRef()
  function insert(before, after = '', sample = '') {
    const field = area.current,
      start = field.selectionStart,
      end = field.selectionEnd,
      value = body.slice(start, end) || sample
    set(body.slice(0, start) + before + value + after + body.slice(end))
    requestAnimationFrame(() => {
      field.focus()
      field.setSelectionRange(start + before.length, start + before.length + value.length)
    })
  }
  return (
    <Form label={label} submit={submit} after={() => set('')}>
      {discussion && (
        <>
          <label>
            Thread title
            <input
              name="subject"
              required
              minLength={2}
              maxLength={140}
              defaultValue={discussion.title}
            />
          </label>
          <label>
            Description
            <input name="summary" maxLength={250} defaultValue={discussion.description} />
          </label>
        </>
      )}
      {quote && (
        <blockquote>
          Quoting {quote.member?.username || 'Deleted member'}: {quote.body.slice(0, 240)}
        </blockquote>
      )}
      <div className="row tools">
        {[
          ['Bold', '**', '**'],
          ['Italic', '*', '*'],
          ['Underline', '~~', '~~'],
          ['Link', '[', '](https://)', 'link'],
          ['Image', '![', '](https://)', 'description'],
          ['Code', '\n```\n', '\n```\n'],
          ['Quote', '\n> '],
          ['List', '\n- '],
          ['🙂', '🙂'],
        ].map(([title, ...args]) => (
          <button type="button" key={title} onClick={() => insert(...args)}>
            {title}
          </button>
        ))}
      </div>
      <label>
        Message
        <textarea
          required
          ref={area}
          name="content"
          maxLength={16000}
          value={body}
          onChange={(e) => set(e.target.value)}
        />
      </label>
      <button type="button" className="gel white" onClick={() => toggle(!preview)}>
        {preview ? 'Hide preview' : 'Preview'}
      </button>
      {preview && <Body text={body} />}
    </Form>
  )
}
