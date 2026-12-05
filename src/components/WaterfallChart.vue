<script setup lang="ts">
import { computed } from 'vue';
import TrendChart from './TrendChart.vue';
import type { Point, Series } from '@/lib/viewTypes';
const props=defineProps<{start:{label:string;value:number};end:{label:string;value:number};steps:{label:string;value:number}[];currency?:boolean}>();
const lines:Series[]=[{key:'total',name:'Total',type:'bar',color:'var(--chart-blue)'},{key:'increase',name:'Increase range',type:'bar',color:'var(--chart-green)'},{key:'decrease',name:'Decrease range',type:'bar',color:'var(--chart-orange)'}];
const points=computed<Point[]>(()=>{
 let running=props.start.value;
 const points:Point[]=[{label:props.start.label,total:running}];
 for(const step of props.steps){
  const next=running+step.value;
  points.push({label:step.label,[step.value>=0?'increase':'decrease']:[Math.min(running,next),Math.max(running,next)]});
  running=next;
 }
 points.push({label:props.end.label,total:props.end.value});
 return points;
});
</script>
<template><TrendChart :points="points" :lines="lines" :height="200" :currency="currency"/></template>
