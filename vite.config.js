import {defineConfig,loadEnv} from 'vite'
export default defineConfig(({mode})=>{
 const {VITE_SUPABASE_URL:url,VITE_SUPABASE_ANON_KEY:key}=loadEnv(mode,process.cwd())
 if(!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url)||!(key?.startsWith('sb_publishable_')||key?.startsWith('ey')&&JSON.parse(Buffer.from(key.split('.')[1],'base64url')).role==='anon'))throw Error('Set a Supabase URL and public client key')
 return {base:'/aerolagoon/',plugins:[{name:'lagoon-csp',transformIndexHtml:html=>html.replace('PROJECT_ORIGINS',`${url} ${url.replace('https:','wss:')}`)}]}
})
