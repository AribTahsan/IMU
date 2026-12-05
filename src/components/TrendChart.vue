<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, useTemplateRef } from 'vue';
import { money, number, shortMoney } from '@/lib/format';
import type { Point, Series } from '@/lib/viewTypes';
const props=withDefaults(defineProps<{points:Point[];lines:Series[];height?:number;currency?:boolean;reference?:string;shadedFrom?:string;annotations?:{label:string;text:string}[];summary?:string;legend?:boolean}>(),{height:250,legend:true});
const colors=['var(--chart-green)','var(--chart-purple)','var(--chart-blue)','var(--chart-orange)','var(--chart-mint)'];
const region=useTemplateRef<HTMLDivElement>('region');
const width=ref(600),focused=ref<number|null>(null);
const left=computed(()=>props.currency?57:44),right=12,top=12;
const bottom=computed(()=>props.height-30);
const maxMin=computed(()=>{
 const values=props.points.flatMap(p=>props.lines.flatMap(l=>Array.isArray(p[l.key])?p[l.key] as number[]:typeof p[l.key]==='number'?[p[l.key] as number]:[]));
 const high=Math.max(0,...values),low=Math.min(0,...values);
 const raw=(high-low)/4||1;const exponent=10**Math.floor(Math.log10(raw));const rounded=[1,2,2.5,5,10].find(v=>v>=raw/exponent)??10;
 const step=rounded*exponent;
 return {min:Math.floor(low/step)*step,max:Math.max(step,Math.ceil(high/step)*step),step};
});
const ticks=computed(()=>{
 const {min,max,step}=maxMin.value;
 return Array.from({length:Math.round((max-min)/step)+1},(_,i)=>min+step*i);
});
const plotWidth=computed(()=>Math.max(20,width.value-left.value-right));
const slot=computed(()=>plotWidth.value/Math.max(1,props.points.length-1));
const labels=computed(()=>{
 const count=props.points.length;
 const stride=Math.max(1,Math.ceil(57/slot.value));
 return props.points.map((p,i)=>({label:p.label,i})).filter(p=>p.i===0||p.i===count-1||(p.i%stride===0&&count-1-p.i>=stride*.7));
});
const picked=computed(()=>focused.value===null?null:props.points[focused.value]);
const aria=computed(()=>props.summary??props.lines.map(l=>l.name).join(', ')+' by period');
const bars=computed(()=>props.lines.filter(l=>l.type==='bar'));
const barWidth=computed(()=>Math.max(3,Math.min(23,slot.value*.72/Math.max(1,bars.value.length))));
let observer:ResizeObserver|undefined;
onMounted(()=>{
 if(!region.value)return;
 width.value=Math.max(160,Math.round(region.value.clientWidth));
 observer=new ResizeObserver(([entry])=>{if(entry)width.value=Math.max(160,Math.round(entry.contentRect.width));});
 observer.observe(region.value);
});
onUnmounted(()=>observer?.disconnect());
function color(line:Series){return line.color??colors[props.lines.indexOf(line)%colors.length];}
function x(i:number){return props.points.length===1?left.value+plotWidth.value/2:left.value+i*slot.value;}
function y(value:number){return bottom.value-(value-maxMin.value.min)/(maxMin.value.max-maxMin.value.min)*(bottom.value-top);}
function getSegments(line:Series){
 const segments:{index:number;value:number}[][]=[];
 let segment:{index:number;value:number}[]=[];
 props.points.forEach((point,index)=>{
  const value=point[line.key];
  if(typeof value==='number')segment.push({index,value});
  else if(segment.length){segments.push(segment);segment=[];}
 });
 if(segment.length)segments.push(segment);
 return segments;
}
function linePath(segment:{index:number;value:number}[]){
 return segment.map((p,i)=>(i?'L':'M')+x(p.index)+' '+y(p.value)).join(' ');
}
function areaPath(segment:{index:number;value:number}[]){
 return linePath(segment)+' L'+x(segment.at(-1)!.index)+' '+y(0)+' L'+x(segment[0].index)+' '+y(0)+' Z';
}
function bandPath(line:Series){
 const area=props.points.flatMap((p,index)=>Array.isArray(p[line.key])?[{index,range:p[line.key] as [number,number]}]:[]);
 if(!area.length)return '';
 return linePath(area.map(p=>({index:p.index,value:p.range[1]})))+' '+[...area].reverse().map(p=>'L'+x(p.index)+' '+y(p.range[0])).join(' ')+' Z';
}
function barRange(point:Point,line:Series):[number,number]{
 const value=point[line.key];
 return Array.isArray(value)?value:typeof value==='number'?[0,value]:[0,0];
}
function locate(event:PointerEvent){
 const bounds=region.value?.getBoundingClientRect();
 if(!bounds)return;
 focused.value=Math.max(0,Math.min(props.points.length-1,Math.round((event.clientX-bounds.left-left.value)/slot.value)));
}
function shift(change:number){focused.value=Math.max(0,Math.min(props.points.length-1,(focused.value??0)+change));}
function axis(value:number){return props.currency?shortMoney(value):number(value);}
function tip(value:Point[string]){
 if(Array.isArray(value))return value.map(v=>props.currency?money(v):number(v,1)).join('–');
 return typeof value==='number'?(props.currency?money(value):number(value,1)):value;
}
</script>
<template>
 <div class="trend-chart">
 <div v-if="!points.length" class="empty">No data to chart in this period.</div>
 <template v-else>
 <div v-if="legend" class="legend"><span v-for="line in lines" :key="line.key"><i :class="{dashed:line.dashed}" :style="{color:color(line)}"/>{{line.name}}</span></div>
 <div ref="region" class="chart vue-chart" :style="{height:height+'px'}" role="img" :aria-label="aria" tabindex="0" @pointermove="locate" @pointerleave="focused=null" @keydown.left.prevent="shift(-1)" @keydown.right.prevent="shift(1)" @blur="focused=null">
  <svg :viewBox="'0 0 '+width+' '+height" preserveAspectRatio="none" aria-hidden="true">
   <template v-if="shadedFrom&&points.some(p=>p.label===shadedFrom)"><rect :x="x(points.findIndex(p=>p.label===shadedFrom))" :y="top" :width="width-right-x(points.findIndex(p=>p.label===shadedFrom))" :height="bottom-top" fill="var(--chart-purple)" opacity=".07"/></template>
   <g v-for="tick in ticks" :key="tick"><line :x1="left" :x2="width-right" :y1="y(tick)" :y2="y(tick)" stroke="var(--line)" stroke-dasharray="4 4"/><text :x="left-7" :y="y(tick)+3" text-anchor="end" class="tick-label">{{axis(tick)}}</text></g>
   <text v-for="tick in labels" :key="tick.i" :x="x(tick.i)" :y="height-8" :text-anchor="tick.i===0?'start':tick.i===points.length-1?'end':'middle'" class="tick-label">{{tick.label}}</text>
   <template v-for="line in lines" :key="line.key">
    <path v-if="line.type==='band'" :d="bandPath(line)" :fill="color(line)" opacity=".19"/>
    <template v-else-if="line.type==='bar'"><rect v-for="(point,i) in points" :key="i" :x="x(i)+(bars.indexOf(line)-bars.length/2)*barWidth" :y="Math.min(y(barRange(point,line)[0]),y(barRange(point,line)[1]))" :width="Math.max(2,barWidth-1)" :height="Math.abs(y(barRange(point,line)[0])-y(barRange(point,line)[1]))" :fill="color(line)" rx="2"/></template>
    <template v-else><g v-for="(segment,i) in getSegments(line)" :key="i"><path v-if="line.type==='area'" :d="areaPath(segment)" :fill="color(line)" opacity=".11"/><path :d="linePath(segment)" fill="none" :stroke="color(line)" stroke-width="2.25" stroke-linejoin="round" stroke-linecap="round" :stroke-dasharray="line.dashed?'5 5':undefined"/><circle v-if="segment.length===1" :cx="x(segment[0].index)" :cy="y(segment[0].value)" r="3" :fill="color(line)"/></g></template>
   </template>
   <template v-for="annotation in [...(reference?[{label:reference,text:'Current'}]:[]),...(annotations??[])]" :key="annotation.label+annotation.text"><g v-if="points.some(p=>p.label===annotation.label)"><line :x1="x(points.findIndex(p=>p.label===annotation.label))" :x2="x(points.findIndex(p=>p.label===annotation.label))" :y1="top" :y2="bottom" stroke="var(--chart-purple)" stroke-dasharray="4 4" opacity=".65"/><text :x="x(points.findIndex(p=>p.label===annotation.label))-3" :y="annotation.text==='Current'?top+12:bottom-5" text-anchor="end" class="tick-label">{{annotation.text}}</text></g></template>
   <line v-if="focused!==null" :x1="x(focused)" :x2="x(focused)" :y1="top" :y2="bottom" stroke="var(--muted)" stroke-dasharray="3 4"/>
  </svg>
  <div v-if="picked" class="chart-tooltip"><strong>{{picked.label}}</strong><div v-for="line in lines.filter(l=>picked?.[l.key]!=null)" :key="line.key"><i :style="{background:color(line)}"/>{{line.name}} <b>{{tip(picked[line.key])}}</b></div></div>
 </div>
 </template>
 </div>
</template>
