<script setup lang="ts">
import { computed } from 'vue';
import { ArrowRight, Sparkles, TrendingUp } from '@lucide/vue';
import { forecast } from '@/lib/calculations';
import { day, DEMO_DATE, money, number } from '@/lib/format';
import { useDemo } from '@/lib/demo';
defineProps<{preview?:boolean}>();
const demo=useDemo();
const action=computed(()=>demo.business.recommendations.find(r=>r.category==='Demand')??demo.business.recommendations[0]);
const demand=computed(()=>forecast(demo.business,'p2',1).at(-1));
const product=computed(()=>demo.business.products.find(p=>p.id==='p1'));
const expiring=computed(()=>demo.business.batches.filter(b=>b.product===product.value?.id&&b.expiry>=DEMO_DATE&&b.expiry<=day(2)).reduce((n,b)=>n+b.quantity,0));
</script>
<template><section class="intelligence" aria-label="Daily Intelligence Brief"><div class="orbit orbit-a"/><div class="orbit orbit-b"/><div class="orbit orbit-c"/><div class="intelligence-content"><div class="intelligence-label"><span class="brief-icon"><Sparkles :size="18"/></span><strong>{{demo.preferences.language==='bn'?'দৈনিক ব্যবসায়িক সারসংক্ষেপ':'Daily Intelligence Brief'}}</strong><span class="brief-badge"><i/> SIMULATED</span></div><h2>{{demo.preferences.language==='bn'?'আগামীর জন্য প্রস্তুত হোন।':'A stronger day is ahead.'}}</h2><p>Tomorrow’s demo forecast points to {{number(demand?.estimate??0)}} units of {{demo.business.products[1]?.name.toLowerCase()??'the featured product'}}.<template v-if="expiring"> Review {{expiring}} units of {{product?.name.toLowerCase()}} nearing their use-by date.</template></p><div class="brief-factors"><span><TrendingUp :size="15"/> <b>{{money(action?.impact??0,demo.preferences.language)}}</b> potential upside</span><span><span class="confidence-dot"/> <b>{{action?.confidence??0}}%</b> demo confidence</span></div><RouterLink to="/dashboard/recommendations" class="brief-link">{{preview?'Explore recommendations':'Review recommended actions'}} <ArrowRight :size="15"/></RouterLink></div></section></template>
