import { defineStore } from 'pinia';
import { day, DEMO_DATE, type Language } from './format';
import { seedAll } from './seed';
import type { BusinessData } from './types';

const storageKey = 'imu-demo-v1';
export type Theme = 'light' | 'dark' | 'system';
type Preferences = { language:Language; notifications:boolean; privacy:boolean };
type State = {active:string;branch:string;data:Record<string,BusinessData>;preferences:Preferences;from:string;to:string;days:number;collapsed:boolean};
function defaults(): State {
 return {active:'bakery',branch:'Main branch',data:seedAll(),preferences:{language:'en',notifications:true,privacy:true},from:day(-29),to:DEMO_DATE,days:30,collapsed:false};
}
function restore(): State {
 const initial=defaults();
 try {
   const saved=JSON.parse(localStorage.getItem(storageKey)??'null') as {state?:Partial<State>;version?:number}|null;
   const state=saved?.state;
   if(saved?.version!==1||!state?.data) return initial;
   const data={...initial.data};
   for(const key of Object.keys(data)) {
     const stored=state.data[key];
     if(stored && stored.business && Array.isArray(stored.transactions) && Array.isArray(stored.products) && Array.isArray(stored.batches)) data[key]={...data[key],...stored};
   }
   return {...initial,...state,data,active:state.active&&Object.hasOwn(data,state.active)?state.active:initial.active,preferences:{...initial.preferences,...state.preferences}};
 } catch { return initial; }
}
export const useDemo=defineStore('imu',{
 state:restore,
 getters:{ business:(s):BusinessData=>s.data[s.active] },
 actions:{
   save(){try{localStorage.setItem(storageKey,JSON.stringify({state:this.$state,version:1}));}catch{/* Demo remains available in memory. */}},
   update(edit:(data:BusinessData)=>BusinessData,key?:string){const business=key??this.active;this.data[business]=edit(this.data[business]);this.save();},
   select(key:string){if(Object.hasOwn(this.data,key)){this.$patch({active:key,branch:'Main branch'});this.save();}},
   setRange(days:number,from=day(1-days),to=DEMO_DATE){if(from&&to&&from<=to){this.$patch({days,from,to});this.save();}},
   reset(){this.$state=defaults();this.save();},
 },
});
