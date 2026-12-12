import React,{useState,useEffect,useContext,createContext} from 'react'
import {Minus,Square,X,Copy} from 'lucide-react'
import {Art} from '../assets/svg/Art'
export const AppContext=createContext(null)
export const useApp=()=>useContext(AppContext)
export function useData(load,deps=[]){
 const {revision}=useApp();const [state,set]=useState({loading:true})
 useEffect(()=>{let active=true;load().then(data=>active&&set({data})).catch(error=>active&&set({error}));return()=>{active=false}},[...deps,revision]);return state
}
export function Panel({title,icon='chat',children,dismiss=false,extra,className=''}){
 const [mode,set]=useState('');const full=mode==='full';const mini=mode==='mini'
 if(mode==='closed')return <button className="reopen" onClick={()=>set('')}>Show {title}</button>
 return <section className={`panel ${className} ${mode}`} onKeyDown={e=>{if(e.key==='Escape')set('')}}><div className="bar"><Art name={icon} size={26}/><h2>{title}</h2>{extra}<button aria-label={`${mini?'Expand':'Minimize'} ${title}`} aria-expanded={!mini} onClick={()=>set(mini?'':'mini')}><Minus/></button><button className="maximize" aria-label={`${full?'Restore':'Maximize'} ${title}`} onClick={()=>set(full?'':'full')}>{full?<Copy/>:<Square/>}</button>{dismiss&&<button aria-label={`Close ${title}`} className="close" onClick={()=>set('closed')}><X/></button>}</div><div className="inside" hidden={mini}>{children}</div></section>
}
export function Empty({children}){return <div className="empty"><Art name="sad" size={54}/><div>{children}</div></div>}
export function Feedback({state}){return state.error?<Empty>Could not load this section. <button onClick={()=>location.reload()}>Retry</button></Empty>:<p role="status">Loading…</p>}
export function Button({children,color='',...props}){return <button className={'gel '+color} {...props}>{children}</button>}
