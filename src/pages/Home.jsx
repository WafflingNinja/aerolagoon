import React from 'react'
import { Panel, useApp, when, Name } from '../components/ui'
import { Art } from '../assets/svg/Art'
import { to } from '../router'
export function Home() {
  const { categories } = useApp()
  return (
    <>
      {categories.map((c) => {
        const latest = c.boards
          .map((b) => b.latest)
          .filter(Boolean)
          .sort((a, b) => b.at.localeCompare(a.at))[0]
        return (
          <Panel
            key={c.id}
            title={c.name}
            icon={c.icon}
            className="directory"
            extra={
              <small
                className="totals"
                title={c.description + ' Latest: ' + (latest?.title || 'None')}
              >
                {c.boards.reduce((s, b) => s + b.threads, 0)} threads ·{' '}
                {c.boards.reduce((s, b) => s + b.posts, 0)} posts
              </small>
            }
          >
            {c.boards.map((b) => (
              <div key={b.id} className="board">
                <Art name={b.icon} size={43} />
                <div className="subject">
                  <a href={to('#board/' + b.id)}>{b.name}</a>
                  <small>{b.description}</small>
                </div>
                <div className="numbers">
                  <strong>{b.threads}</strong>
                  <small>Threads</small>
                </div>
                <div className="numbers">
                  <strong>{b.posts}</strong>
                  <small>Posts</small>
                </div>
                <div className="latest">
                  {b.latest ? (
                    <>
                      <a href={to('#post/' + b.latest.post)}>{b.latest.title}</a>
                      <small>
                        <Name name={b.latest.username} role={b.latest.role} /> · {when(b.latest.at)}
                      </small>
                    </>
                  ) : (
                    <a href={to('#board/' + b.id)}>No threads yet. Start the first one</a>
                  )}
                </div>
              </div>
            ))}
          </Panel>
        )
      })}
    </>
  )
}
