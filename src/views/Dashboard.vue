<script setup lang="ts">
import { computed } from 'vue';
import { ArrowDownRight, ArrowUpRight, CalendarDays, ChevronRight, CircleDollarSign, CloudSun, FileText, FlaskConical, Leaf, PackageSearch, ShoppingBag, Sparkles, Trash2, TrendingUp, Wallet, Wheat, Zap } from '@lucide/vue';
import { carbonTotal, change, finance, forecast, performance, previous, series, stock, uniqueOpportunity } from '@/lib/calculations';
import { dateLabel, day, DEMO_DATE, money, number, pct } from '@/lib/format';
import { useDemo } from '@/lib/demo';
import PageHeader from '@/components/PageHeader.vue';
import UiPanel from '@/components/UiPanel.vue';
import MetricCard from '@/components/MetricCard.vue';
import ShareChart from '@/components/ShareChart.vue';
import RecommendationList from '@/components/RecommendationList.vue';
import PerformancePanel from '@/components/PerformancePanel.vue';
import IntelligenceBrief from '@/components/IntelligenceBrief.vue';
const demo=useDemo();
const lang=computed(()=>demo.preferences.language),business=computed(()=>demo.business);
const totals=computed(()=>finance(business.value,demo.from,demo.to));
const prior=computed(()=>previous(demo.from,demo.to));
const before=computed(()=>finance(business.value,prior.value.from,prior.value.to));
const past=computed(()=>series(business.value,demo.from,demo.to,10));
const best=computed(()=>performance(business.value,demo.from,demo.to).slice(0,5));
const due=computed(()=>business.value.batches.filter(b=>b.quantity>0&&b.expiry<=day(3)).slice().sort((a,b)=>a.expiry.localeCompare(b.expiry)).slice(0,5));
const next=computed(()=>forecast(business.value,'',1).at(-1));
const waste=computed(()=>{
 const groups=new Map<string,number>();
 business.value.waste.filter(w=>w.date>=demo.from&&w.date<=demo.to).forEach(w=>groups.set(w.reason,(groups.get(w.reason)??0)+w.weight));
 return [...groups].map(([name,value])=>({name,value}));
});
const metrics=[
 {key:'revenue',label:'Total revenue',bn:'মোট আয়',icon:CircleDollarSign,tone:'green',link:'finance',cost:false},
 {key:'gross',label:'Gross profit',bn:'মোট মুনাফা',icon:TrendingUp,tone:'blue',link:'finance',cost:false},
 {key:'expenses',label:'Operating expenses',bn:'পরিচালন ব্যয়',icon:Wallet,tone:'purple',link:'finance',cost:true},
 {key:'weight',label:'Food waste',bn:'খাদ্য বর্জ্য',icon:Trash2,tone:'orange',link:'waste',cost:true},
] as const;
const rows=computed(()=>metrics.map(m=>({...m,value:m.key==='weight'?number(totals.value.weight,1,lang.value)+' kg':money(totals.value[m.key],lang.value),delta:change(totals.value[m.key],before.value[m.key]),spark:past.value.map(p=>p[m.key])})));
const owner=computed(()=>business.value.business.owner.split(' ')[0]);
function ask(){window.dispatchEvent(new Event('imu:ask'));}
</script>
<template>
 <div class="dashboard-content">
  <PageHeader :title="lang==='bn'?'স্বাগতম, '+owner:'Good afternoon, '+owner" :subtitle="lang==='bn'?'আজ আপনার ব্যবসার সারসংক্ষেপ দেখুন।':'Here’s what’s happening at '+business.business.name+' today.'">
   <template #kicker>BUSINESS COMMAND CENTER <span class="kicker-dot"/> {{dateLabel(DEMO_DATE,lang)}}</template>
   <RouterLink to="/dashboard/reports" class="button button-outline"><FileText :size="16"/> Generate report</RouterLink><button type="button" class="button button-primary" @click="ask"><Sparkles :size="16"/> Ask IMU</button>
  </PageHeader>
  <div class="section-caption"><div><h2>{{lang==='bn'?'ব্যবসার সারসংক্ষেপ':'Business overview'}}</h2><span>{{dateLabel(demo.from,lang)}} – {{dateLabel(demo.to,lang)}}</span></div><span class="badge tone-demo"><FlaskConical :size="12"/> {{lang==='bn'?'ডেমো তথ্য':'Demo data'}}</span></div>
  <div class="grid metrics-four"><MetricCard v-for="row in rows" :key="row.key" :label="lang==='bn'?row.bn:row.label" :value="row.value" :icon="row.icon" :tone="row.tone" :href="'/dashboard/'+row.link" :spark="row.spark"><template v-if="row.delta!==null"><span class="delta" :class="(row.cost?row.delta<=0:row.delta>=0)?'positive':'negative'"><ArrowUpRight v-if="row.delta>=0" :size="13"/><ArrowDownRight v-else :size="13"/> {{pct(Math.abs(row.delta))}}</span><span class="prev-copy">vs. prior period</span></template><span v-else class="prev-copy">No prior-period activity</span></MetricCard></div>
  <div class="grid dashboard-feature"><PerformancePanel/><div class="intelligence-stack"><IntelligenceBrief/><UiPanel class="tomorrow" title="Tomorrow’s demand" subtitle="Simulated whole-catalog forecast"><div class="tomorrow-row"><span class="tile tone-purple"><Wheat :size="18"/></span><div><strong>{{number(next?.estimate??0,0,lang)}} units</strong><small>{{next?.interval.join('–')}} unit prediction range</small></div><RouterLink to="/dashboard/forecasting" class="top-icon" aria-label="Explore demand forecast"><ChevronRight :size="17"/></RouterLink></div></UiPanel></div></div>
  <div class="grid three-cols">
   <UiPanel title="Top products" subtitle="Ranked by sales revenue"><template #actions><RouterLink to="/dashboard/analytics" class="text-link">See analytics <ArrowUpRight :size="14"/></RouterLink></template><div v-for="(p,i) in best" :key="p.id" class="rank-row"><span class="tile" :class="'tone-'+['green','orange','purple','blue','green'][i]"><ShoppingBag :size="15"/></span><div><strong>{{p.name}}</strong><small>{{p.sold}} sold · {{p.category}}</small></div><b>{{money(p.revenue,lang)}}</b></div></UiPanel>
   <UiPanel title="Inventory watch" subtitle="Batches closest to their use-by date"><template #actions><RouterLink to="/dashboard/inventory" class="text-link">Inventory <ArrowUpRight :size="14"/></RouterLink></template><div v-for="batch in due" :key="batch.id" class="rank-row"><span class="tile tone-orange"><PackageSearch :size="15"/></span><div><strong>{{business.products.find(p=>p.id===batch.product)?.name}}</strong><small>{{batch.quantity}} units · {{dateLabel(batch.expiry,lang)}}</small></div><span class="badge" :class="batch.expiry<DEMO_DATE?'tone-red':'tone-orange'">{{batch.expiry<DEMO_DATE?'Expired':'Review'}}</span></div><p v-if="!due.length" class="empty">No batches near expiry.</p></UiPanel>
   <UiPanel title="Context signals" :subtitle="business.business.area+' · simulated inputs'"><template #actions><RouterLink to="/dashboard/location" class="text-link">Explore <ArrowUpRight :size="14"/></RouterLink></template><div v-for="signal in business.signals.slice(0,4)" :key="signal.id" class="rank-row"><span class="tile tone-blue"><CloudSun :size="16"/></span><div><strong>{{signal.name}}</strong><small>{{signal.category}} · {{dateLabel(signal.date,lang)}}</small></div></div></UiPanel>
  </div>
  <div class="grid dashboard-feature"><UiPanel title="Action Center" subtitle="Prioritized decisions based on the shared demo records"><template #actions><RouterLink to="/dashboard/recommendations" class="text-link">All recommendations <ArrowUpRight :size="14"/></RouterLink></template><RecommendationList :limit="3" compact/></UiPanel><UiPanel title="Savings &amp; sustainability" subtitle="Activity data and illustrative estimates"><div class="impact-mini"><div><span class="tile tone-green"><Leaf :size="18"/></span><div><small>Estimated emissions</small><b>{{number(carbonTotal(business,demo.from,demo.to),1,lang)}} kg CO₂e</b></div></div><div><span class="tile tone-orange"><Trash2 :size="18"/></span><div><small>Recorded avoidable loss</small><b>{{money(totals.loss,lang)}}</b></div></div><div><span class="tile tone-purple"><Zap :size="18"/></span><div><small>Estimated savings opportunities</small><b>{{money(uniqueOpportunity(business),lang)}}</b></div></div></div></UiPanel></div>
  <div class="grid two-cols"><UiPanel title="Waste by reason" subtitle="Recorded kilograms during this period"><ShareChart :points="waste" label="Recorded food waste by reason"/></UiPanel><UiPanel title="Recent activity" subtitle="Updates to this demo business"><div v-for="a in business.activity.slice(0,6)" :key="a.id" class="rank-row"><span class="tile tone-green"><CalendarDays :size="15"/></span><div><strong>{{a.label}}</strong><small>{{dateLabel(a.date,lang)}}</small></div></div><p class="muted spaced">{{number(business.products.filter(p=>stock(business,p.id)>0).length)}} products with stock on hand</p></UiPanel></div>
 </div>
</template>
