import React,{useEffect,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {directory} from './api/client'
import {useRoute} from './router'
import {AppContext,Feedback} from './components/ui'
import {Paint,Art} from './assets/svg/Art'
import {Home} from './pages/Home'
import './styles/base.css'
function App(){
 const route=useRoute(),[categories,set]=useState(),[error,fail]=useState(),[revision,bump]=useState(0)
 useEffect(()=>{directory().then(set).catch(fail)},[revision])
 return <AppContext.Provider value={{categories,route,revision,refresh:()=>bump(x=>x+1)}}><Paint/><div className="sky"/><header><nav><a className="logo" href="#home"><Art name="globe" size={50}/>AeroLagoon</a><a href="#forums">Forums</a></nav></header><main tabIndex="-1"><div className="welcome"><h1>Welcome to AeroLagoon!</h1><p>A community for Frutiger Aero, retro tech and the old web.</p></div>{categories?<Home/>:<Feedback state={{error}}/>}</main></AppContext.Provider>
}
createRoot(document.getElementById('root')).render(<App/>)
