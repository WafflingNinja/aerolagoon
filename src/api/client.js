import {createClient} from '@supabase/supabase-js'
const storage={getItem:k=>sessionStorage.getItem(k)??localStorage.getItem(k),setItem(k,v){(localStorage.remember==='yes'?localStorage:sessionStorage).setItem(k,v)},removeItem(k){localStorage.removeItem(k);sessionStorage.removeItem(k)}}
export const db=createClient(import.meta.env.VITE_SUPABASE_URL,import.meta.env.VITE_SUPABASE_ANON_KEY,{auth:{storage}})
export async function get(request){const {data,error}=await request;if(error)throw error;return data}
export const directory=()=>get(db.from('categories').select('*,boards(*)').order('id').order('id',{referencedTable:'boards'}))
