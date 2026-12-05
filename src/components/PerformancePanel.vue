<script setup lang="ts">
import { computed, ref } from 'vue';
import { series } from '@/lib/calculations';
import { dateLabel, day, DEMO_DATE } from '@/lib/format';
import { useDemo } from '@/lib/demo';
import type { Point, Series } from '@/lib/viewTypes';
import UiPanel from './UiPanel.vue';
import TrendChart from './TrendChart.vue';
defineProps<{preview?:boolean}>();
const demo=useDemo(),period=ref('Month');
const lines:Series[]=[{key:'revenue',name:'Revenue',type:'area'},{key:'gross',name:'Gross profit',color:'var(--chart-blue)'},{key:'expenses',name:'Expenses',color:'var(--chart-orange)'},{key:'forecast',name:'Forecast',color:'var(--chart-purple)',dashed:true}];
const points=computed<Point[]>(()=>{
 const {business,from,to}=demo;
 if(period.value==='Day'){
  const sales=business.transactions.filter(t=>t.date===to);
  return Array.from({length:14},(_,i)=>{
   const chosen=sales.filter(t=>t.hour===i+8),revenue=chosen.reduce((s,t)=>s+t.subtotal-t.discount,0);
   return {label:(i+8)+':00',revenue,gross:revenue-chosen.flatMap(t=>t.items).reduce((s,t)=>s+t.cost*t.quantity,0),expenses:null,forecast:null};
  });
 }
 const selected=period.value==='Month'?from:day(period.value==='Year'?-103:-6,to);
 const history=series(business,selected,to,period.value==='Year'?12:period.value==='Week'?7:16);
 const latest=history.at(-1);
 if(to!==DEMO_DATE||!latest)return history;
 const mean=history.slice(-4).reduce((sum,p)=>sum+p.revenue,0)/Math.min(4,history.length);
 return [...history.slice(0,-1),{...latest,forecast:latest.revenue},...([1,2].map((offset,index)=>({label:dateLabel(day(offset*(period.value==='Week'?1:2),to)),revenue:null,gross:null,expenses:null,forecast:Math.round(mean*[1.055,1.12][index])})))];
});
</script>
<template><UiPanel title="Business performance" subtitle="Revenue, gross profit, and operating expenses" class="performance-panel"><template #actions><div class="segments" aria-label="Chart period"><button v-for="p in ['Day','Week','Month','Year']" :key="p" type="button" :aria-pressed="period===p" @click="period=p">{{p}}</button></div></template><TrendChart :points="points" :lines="lines" :shaded-from="points.find(p=>p.forecast!==null)?.label" :height="preview?205:254" currency/></UiPanel></template>
