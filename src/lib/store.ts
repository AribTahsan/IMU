'use client';
import { useEffect, useSyncExternalStore } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import { seedAll } from './seed';
import { day, DEMO_DATE, type Language } from './format';
import type { BusinessData } from './types';

type Preferences = { language:Language; notifications:boolean; privacy:boolean };
type State = {
 active:string; branch:string; data:Record<string,BusinessData>; preferences:Preferences;
 from:string; to:string; days:number; collapsed:boolean;
 select:(key:string)=>void; setBranch:(branch:string)=>void; setRange:(days:number,from?:string,to?:string)=>void;
 toggleSidebar:()=>void; update:(edit:(current:BusinessData)=>BusinessData, key?:string)=>void;
 setPreferences:(edit:Partial<Preferences>)=>void; reset:()=>void;
};
const defaultPreferences:Preferences={language:'en',notifications:true,privacy:true};
const safeStorage:StateStorage={
 getItem(name){try{return localStorage.getItem(name);}catch{return null;}},
 setItem(name,value){try{localStorage.setItem(name,value);}catch{/* in-memory demo */}},
 removeItem(name){try{localStorage.removeItem(name);}catch{/* in-memory demo */}}
};
export const useImu=create<State>()(persist((set)=>({
 active:'bakery',branch:'Main branch',data:seedAll(),preferences:defaultPreferences,from:day(-29),to:DEMO_DATE,days:30,collapsed:false,
 select:(active)=>set({active,branch:'Main branch'}),
 setBranch:(branch)=>set({branch}),
 setRange:(days,from,to)=>set({days,from:from??day(1-days),to:to??DEMO_DATE}),
 toggleSidebar:()=>set(state=>({collapsed:!state.collapsed})),
 update:(edit,key)=>set(state=>{
   const business=key??state.active;
   return {data:{...state.data,[business]:edit(state.data[business])}};
 }),
 setPreferences:(edit)=>set(state=>({preferences:{...state.preferences,...edit}})),
 reset:()=>set({active:'bakery',branch:'Main branch',data:seedAll(),preferences:defaultPreferences,from:day(-29),to:DEMO_DATE,days:30,collapsed:false})
}),{
 name:'imu-demo-v1',version:1,storage:createJSONStorage(()=>safeStorage),skipHydration:true,
 partialize:({active,branch,data,preferences,from,to,days,collapsed})=>({active,branch,data,preferences,from,to,days,collapsed}),
 merge:(saved,current)=>{
   if(!saved||typeof saved!=='object') return current;
   const persisted=saved as Partial<State>;
   if(!persisted.data || !Object.keys(current.data).every(key=>Array.isArray(persisted.data?.[key]?.transactions)&&Array.isArray(persisted.data?.[key]?.batches)&&Array.isArray(persisted.data?.[key]?.products))) return current;
   return {...current,...persisted,active:persisted.active&&current.data[persisted.active]?persisted.active:current.active,preferences:{...defaultPreferences,...persisted.preferences}};
 }
}));
export const useBusiness=()=>useImu(s=>s.data[s.active]);
const subscribe=()=>()=>{};
export function useClient() { return useSyncExternalStore(subscribe,()=>true,()=>false); }
export function HydrateStore() {
 useEffect(()=>{void useImu.persist.rehydrate();},[]);
 return null;
}
