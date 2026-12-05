<script setup lang="ts">
import { computed, ref } from 'vue';
import { CalendarDays, ChartSpline, CloudSun, PackageCheck, Sparkles, Target } from '@lucide/vue';
import { accuracy, forecast, stock } from '@/lib/calculations';
import { dateLabel, day, DEMO_DATE, number, pct } from '@/lib/format';
import { useDemo } from '@/lib/demo';
import type { Forecast } from '@/lib/types';
import type { Point, Series } from '@/lib/viewTypes';
import PageHeader from '@/components/PageHeader.vue';
import UiPanel from '@/components/UiPanel.vue';
import UiDialog from '@/components/UiDialog.vue';
import MetricCard from '@/components/MetricCard.vue';
import TrendChart from '@/components/TrendChart.vue';
import WaterfallChart from '@/components/WaterfallChart.vue';
const demo=useDemo();
const product=ref(''),horizon=ref(7),granularity=ref('Daily'),detail=ref('');
const points=computed(()=>forecast(demo.business,product.value,horizon.value,granularity.value));
const tomorrow=computed(()=>forecast(demo.business,product.value,1).at(-1)!);
const evaluation=computed(()=>accuracy(points.value));
const choice=computed(()=>demo.business.products.find(p=>p.id===product.value));
const selected=computed(()=>demo.business.products.find(p=>p.id===detail.value));
const detailPoints=computed(()=>selected.value?forecast(demo.business,selected.value.id,7):[]);
const detailTomorrow=computed(()=>selected.value?forecast(demo.business,selected.value.id,1).at(-1):undefined);
const nextSignals=computed(()=>demo.business.signals.filter(s=>s.date>=DEMO_DATE&&s.date<=day(horizon.value)));
const baseline=computed(()=>forecast({...demo.business,signals:[]},product.value,1).at(-1)!.estimate);
const steps=computed(()=>{
 const current=demo.business.signals.filter(s=>s.date===day(1)).map(s=>({label:s.category,value:Math.round(baseline.value*s.impact/100)}));
 const difference=tomorrow.value.estimate-baseline.value-current.reduce((sum,s)=>sum+s.value,0);
 return difference?[...current,{label:'Rounding',value:difference}]:current;
});
const annotations=computed(()=>granularity.value==='Daily'?nextSignals.value.filter(s=>points.value.some(p=>p.date===s.date)).slice(0,3).map(s=>({label:dateLabel(s.date),text:s.category})):[]);
const rows=computed(()=>demo.business.products.filter(p=>!p.archived&&(!product.value||p.id===product.value)).slice(0,6).map(p=>({...p,next:forecast(demo.business,p.id,1).at(-1)!,available:stock(demo.business,p.id,true)})));
const lines:Series[]=[{key:'interval',name:'Prediction range',type:'band',color:'var(--chart-purple)'},{key:'actual',name:'Actual demand',color:'var(--chart-green)'},{key:'prior',name:'Historical prediction',color:'var(--chart-blue)',dashed:true},{key:'future',name:'Future prediction',color:'var(--chart-purple)',dashed:true}];
function chart(values:Forecast[]):Point[]{return values.map(p=>({label:p.label,actual:p.actual,prior:p.actual!==null?p.estimate:null,future:p.future,interval:p.future!==null?p.interval:null}));}
</script>
<template>
 <PageHeader title="Demand Forecasting" subtitle="Plan production and stock with simulated forecasts informed by local context." kicker="DEMAND INTELLIGENCE"><span class="badge tone-demo">Simulated model</span></PageHeader>
 <div class="grid three-cols"><MetricCard label="Tomorrow’s predicted demand" :value="number(tomorrow.estimate)+' units'" :icon="ChartSpline" note="Daily horizon · selected catalog"/><MetricCard label="Tomorrow’s prediction range" :value="tomorrow.interval.join('–')+' units'" :icon="Target" tone="purple" note="Illustrative range"/><MetricCard label="Signals in horizon" :value="String(nextSignals.length)" :icon="CloudSun" tone="blue" note="Weather, events and schedules"/></div>
 <div class="grid dashboard-feature"><UiPanel title="Demand outlook" :subtitle="(choice?.name??'All products')+' · actual sales and simulated predictions'"><div class="filter-row"><select v-model="product" aria-label="Forecast product"><option value="">All products</option><option v-for="p in demo.business.products.filter(p=>!p.archived)" :key="p.id" :value="p.id">{{p.name}}</option></select><select v-model="granularity" aria-label="Forecast granularity"><option v-for="g in ['Hourly','Daily','Weekly','Monthly']" :key="g">{{g}}</option></select><select v-model.number="horizon" aria-label="Forecast horizon"><option v-for="n in [3,7,14,30,60]" :key="n" :value="n">{{n}} {{granularity==='Hourly'?'hours':'days'}}</option></select></div>
 <TrendChart :points="chart(points)" :lines="lines" :height="302" :reference="points.find(p=>p.future!==null)?.label" :annotations="annotations" :summary="granularity+' historical demand and simulated prediction intervals'"/>
 <details class="spaced"><summary>View chart data</summary><div class="table-scroll"><table class="simple-table"><thead><tr><th>Period</th><th>Actual units</th><th>Prediction</th><th>Interval</th></tr></thead><tbody><tr v-for="p in points" :key="p.label"><td>{{p.label}}</td><td>{{p.actual??'—'}}</td><td>{{p.estimate}}</td><td>{{p.interval.join('–')}}</td></tr></tbody></table></div></details></UiPanel>
 <UiPanel title="What may shift demand" subtitle="Context signals and their demo assumptions"><div v-for="signal in nextSignals.length?nextSignals:demo.business.signals" :key="signal.id" class="rank-row"><span class="tile tone-purple"><CloudSun v-if="signal.category==='Weather'" :size="15"/><CalendarDays v-else :size="15"/></span><div><strong>{{signal.name}}</strong><small>{{dateLabel(signal.date)}} · {{signal.description}}</small></div><span class="badge tone-purple">+{{signal.impact}}%</span></div><RouterLink class="text-link spaced" to="/dashboard/location">Inspect local signals</RouterLink></UiPanel></div>
 <div class="grid two-cols"><UiPanel title="Tomorrow’s contextual adjustment" subtitle="Simulated model contributions in units"><WaterfallChart :start="{label:'Baseline',value:baseline}" :end="{label:'Predicted',value:tomorrow.estimate}" :steps="steps"/><p class="muted">Context adjustments represent assumptions in the demo forecast. Historical sales establish the baseline.</p></UiPanel>
 <UiPanel title="Historical forecast evaluation" subtitle="Illustrative checks against synthetic actual sales"><div class="evidence"><div v-for="[name,value,description] in [['MAE',number(evaluation.mae,1),'Average absolute error in units'],['RMSE',number(evaluation.rmse,1),'Root mean square error emphasizes large misses'],['WAPE',pct(evaluation.wape),'Absolute error divided by actual volume'],['Bias',number(evaluation.bias,1)+' units','Average predicted units minus actual units'],['Interval coverage',pct(evaluation.coverage),'Share of observations inside the modeled interval']]" :key="name"><small>{{name}}</small><b>{{value}}</b><small>{{description}}</small></div></div><span class="badge tone-orange"><Sparkles :size="13"/> Illustrative evaluation</span></UiPanel></div>
 <UiPanel title="Operational planning" subtitle="Review forecast volume against saleable on-hand stock"><div v-for="row in rows" :key="row.id" class="rank-row"><span class="tile tone-green"><PackageCheck :size="16"/></span><div><strong>{{row.name}}</strong><small>{{row.next.estimate}} predicted · {{row.available}} saleable · {{Math.max(0,row.next.estimate-row.available)}} suggested extra units</small></div><button class="button button-outline button-small" @click="detail=row.id">Product forecast</button></div></UiPanel>
 <UiDialog :open="!!selected" :title="selected?.name??'Product forecast'" description="Product-level production guidance" drawer @close="detail=''"><div v-if="selected&&detailTomorrow" class="detail-body"><TrendChart :points="chart(detailPoints)" :lines="lines" :height="225"/><div class="evidence"><div><small>Saleable stock</small><b>{{stock(demo.business,selected.id,true)}}</b></div><div><small>Tomorrow’s stock target</small><b>{{detailTomorrow.estimate}}</b></div><div><small>Illustrative safety stock</small><b>{{detailTomorrow.interval[1]-detailTomorrow.estimate}}</b></div></div><p>Review early-expiry batches before replenishing. Consider excess stock against the lower demand bound of {{detailTomorrow.interval[0]}} units.</p><RouterLink to="/dashboard/purchases" class="text-link">Review purchasing</RouterLink></div></UiDialog>
</template>
