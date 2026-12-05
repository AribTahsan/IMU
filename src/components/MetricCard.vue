<script setup lang="ts">
import type { Component } from 'vue';
import { ArrowUpRight } from '@lucide/vue';
defineProps<{label:string;value:string;icon?:Component;tone?:string;note?:string;href?:string;spark?:number[]}>();
function sparkPoints(values:number[]){
 const low=Math.min(...values),high=Math.max(...values);
 return values.map((value,index)=>[index*72/Math.max(1,values.length-1),22-(value-low)/Math.max(1,high-low)*18].join(',')).join(' ');
}
</script>
<template><article class="stat"><div class="stat-top"><span v-if="icon" class="tile" :class="'tone-'+(tone||'green')"><component :is="icon" :size="17"/></span><RouterLink v-if="href" :to="href" class="inline-icon" :aria-label="'View '+label"><ArrowUpRight :size="15"/></RouterLink></div><div class="stat-label">{{label}}</div><div class="stat-value">{{value}}</div><div v-if="note||$slots.default" class="stat-note"><slot>{{note}}</slot></div><svg v-if="spark?.length" class="sparkline" :class="'spark-'+tone" width="74" height="26" viewBox="-1 0 74 26" aria-hidden="true"><polyline :points="sparkPoints(spark)" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg></article></template>
