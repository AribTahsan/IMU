<script setup lang="ts">
import { computed } from 'vue';
import { number } from '@/lib/format';
const props=defineProps<{points:{name:string;value:number}[];label:string}>();
const colors=['var(--chart-green)','var(--chart-purple)','var(--chart-blue)','var(--chart-orange)','var(--chart-mint)','var(--chart-red)'];
const circumference=Math.PI*106;
const slices=computed(()=>{
 const valid=props.points.filter(p=>p.value>0),total=valid.reduce((sum,p)=>sum+p.value,0);
 let offset=0;
 return valid.map((p,i)=>{const length=circumference*p.value/total;const slice={...p,length,offset,color:colors[i%colors.length]};offset+=length;return slice;});
});
</script>
<template>
 <div v-if="!slices.length" class="empty">No recorded activity in this period.</div>
 <div v-else class="pie-layout"><svg viewBox="0 0 134 134" role="img" :aria-label="label"><circle v-for="slice in slices" :key="slice.name" cx="67" cy="67" r="53" fill="none" :stroke="slice.color" stroke-width="18" :stroke-dasharray="Math.max(0,slice.length-2)+' '+circumference" :stroke-dashoffset="-slice.offset" transform="rotate(-90 67 67)"><title>{{slice.name}} · {{number(slice.value,2)}}</title></circle></svg><div class="pie-labels"><span v-for="slice in slices" :key="slice.name"><i class="chart-dot" :style="{background:slice.color}"/>{{slice.name}} <b>{{number(slice.value,1)}}</b></span></div></div>
</template>
