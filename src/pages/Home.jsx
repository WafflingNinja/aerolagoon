import React from 'react'
import {Panel,useApp} from '../components/ui'
import {Art} from '../assets/svg/Art'
export function Home(){const {categories}=useApp();return <>{categories.map(c=><Panel key={c.id} title={c.name} icon={c.icon} className="directory">{c.boards.map(b=><div key={b.id} className="board"><Art name={b.icon}/><div><strong>{b.name}</strong><small>{b.description}</small></div></div>)}</Panel>)}</>}
