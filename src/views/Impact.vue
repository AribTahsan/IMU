<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { CalendarClock, Cloud, Droplets, Leaf, Plus, Trash2, Wallet, Zap } from '@lucide/vue';
import { carbon, finance, previous, series, stock } from '@/lib/calculations';
import { dateLabel, day, DEMO_DATE, money, number, pct } from '@/lib/format';
import { factors } from '@/lib/seed';
import { id, recordWaste } from '@/lib/services';
import { useDemo } from '@/lib/demo';
import { attempt, notify } from '@/lib/ui';
import type { CarbonEstimate, WasteRecord } from '@/lib/types';
import type { Column } from '@/lib/viewTypes';
import PageHeader from '@/components/PageHeader.vue';
import UiPanel from '@/components/UiPanel.vue';
import UiDialog from '@/components/UiDialog.vue';
import MetricCard from '@/components/MetricCard.vue';
import DataGrid from '@/components/DataGrid.vue';
import TrendChart from '@/components/TrendChart.vue';
import ShareChart from '@/components/ShareChart.vue';
defineProps<{mode:'waste'|'sustainability'}>();
const demo=useDemo(),open=ref(false),chosen=ref(''),discount=ref(15),reviewed=ref(false),resource=ref('power');
watch([chosen,discount],()=>{reviewed.value=false;});
const reasons=['Expired','Overstock','Damaged','Spoilage','Preparation waste','Unsold products','Other'];
const summary=computed(()=>finance(demo.business,demo.from,demo.to));
const prior=computed(()=>previous(demo.from,demo.to));
const baseline=computed(()=>finance(demo.business,prior.value.from,prior.value.to));
const list=computed(()=>demo.business.waste.filter(w=>w.date>=demo.from&&w.date<=demo.to).slice().reverse());
const productName=(key:string)=>demo.business.products.find(p=>p.id===key)?.name??key;
const groups=computed(()=>Array.from(new Set(list.value.map(row=>row.reason))).map(name=>({name,value:list.value.filter(r=>r.reason===name).reduce((a,b)=>a+b.weight,0)})));
const byProduct=computed(()=>Array.from(new Set(list.value.map(r=>r.product))).map(key=>({key,name:productName(key),value:list.value.filter(r=>r.product===key).reduce((a,b)=>a+b.weight,0)})).sort((a,b)=>b.value-a.value));
const near=computed(()=>demo.business.batches.filter(b=>b.quantity>0&&b.expiry<=day(3)).slice().sort((a,b)=>a.expiry.localeCompare(b.expiry)));
const eligible=computed(()=>demo.business.products.filter(p=>!p.archived&&near.value.some(b=>b.product===p.id&&b.expiry>=DEMO_DATE)));
const candidate=computed(()=>eligible.value.find(p=>p.id===chosen.value)??eligible.value[0]);
const count=computed(()=>near.value.filter(b=>b.product===candidate.value?.id&&b.expiry>=DEMO_DATE).reduce((sum,b)=>sum+b.quantity,0));
const expected=computed(()=>Math.min(count.value,Math.round(count.value*(.28+discount.value/130))));
const price=computed(()=>(candidate.value?.price??0)*(1-discount.value/100));
const carbonRows=computed(()=>carbon(demo.business,demo.from,demo.to));
const carbonTotal=computed(()=>carbonRows.value.reduce((sum,r)=>sum+r.amount,0));
const intensity=computed(()=>summary.value.revenue?carbonTotal.value/(summary.value.revenue/1000):0);
const dimensions=computed(()=>[
 {label:'Waste cost efficiency',value:summary.value.revenue?Math.max(0,100-summary.value.loss/summary.value.revenue*4000):0},
 {label:'Saleable inventory share',value:demo.business.products.reduce((a,p)=>a+stock(demo.business,p.id,true),0)/Math.max(1,demo.business.batches.reduce((a,b)=>a+b.quantity,0))*100},
 {label:'Carbon intensity',value:summary.value.revenue?Math.max(0,100-intensity.value*32):0},
]);
const score=computed(()=>dimensions.value.reduce((sum,d)=>sum+d.value,0)/dimensions.value.length);
const wasteCols:Column<WasteRecord>[]=[{key:'date',label:'Date',value:w=>w.date},{key:'name',label:'Product',value:w=>productName(w.product)},{key:'reason',label:'Reason',value:w=>w.reason},{key:'quantity',label:'Units',value:w=>w.quantity},{key:'weight',label:'Weight (kg)',value:w=>w.weight},{key:'loss',label:'Cost',value:w=>w.loss}];
const factorCols:Column<CarbonEstimate>[]=[{key:'label',label:'Activity',value:r=>r.label},{key:'activity',label:'Recorded sample quantity',value:r=>r.activity},{key:'factor',label:'Demo factor',value:r=>r.factor.value},{key:'scope',label:'Scope',value:r=>r.factor.scope},{key:'amount',label:'Estimated kg CO₂e',value:r=>r.amount}];
function log(event:SubmitEvent){
 const f=new FormData(event.currentTarget as HTMLFormElement);
 attempt(()=>{demo.update(d=>recordWaste(d,String(f.get('product')),Number(f.get('quantity')),String(f.get('reason'))));open.value=false;notify('Waste recorded and inventory updated');});
}
function discountReview(){
 if(!candidate.value||!reviewed.value)return;
 const label='Discount preview reviewed · '+candidate.value.name+' · '+discount.value+'%';
 demo.update(d=>({...d,activity:[{id:id('ACT'),label,date:DEMO_DATE},...d.activity]}));reviewed.value=false;notify('Simulated discount review saved');
}
function addResource(event:SubmitEvent){
 const f=new FormData(event.currentTarget as HTMLFormElement);
 demo.update(d=>({...d,resources:[...d.resources,{id:id('RES'),date:String(f.get('date')),factor:resource.value,quantity:Number(f.get('quantity'))}]}));
 open.value=false;notify('Resource activity recorded');
}
</script>
<template>
 <template v-if="mode==='waste'">
 <PageHeader title="Waste Management" subtitle="Track discarded food, understand the cost, and find ways to keep saleable stock moving."><button class="button button-primary" @click="open=true"><Plus :size="16"/> Log waste</button></PageHeader>
 <div class="grid three-cols"><MetricCard label="Recorded food waste" :value="number(summary.weight,2)+' kg'" :icon="Trash2" tone="orange"/><MetricCard label="Cost of discarded stock" :value="money(summary.loss)" :icon="Wallet" tone="red"/><MetricCard label="Waste cost / sales revenue" :value="pct(summary.revenue?summary.loss/summary.revenue*100:0)" :icon="Leaf"/></div>
 <div class="grid dashboard-feature"><UiPanel title="Recorded waste trend" subtitle="Weight and timing from the waste ledger"><TrendChart :points="series(demo.business,demo.from,demo.to)" :lines="[{key:'weight',name:'Waste (kg)',type:'area',color:'var(--chart-orange)'}]"/></UiPanel><UiPanel title="Waste by reason"><ShareChart :points="groups" label="Recorded waste kilograms by reason"/></UiPanel></div>
 <div class="grid two-cols"><UiPanel title="Use-by timeline" subtitle="Check early batches before production or discounts"><div v-for="b in near.slice(0,7)" :key="b.id" class="rank-row"><span class="tile tone-orange"><CalendarClock :size="15"/></span><div><strong>{{productName(b.product)}}</strong><small>{{b.quantity}} units · {{dateLabel(b.expiry)}}</small></div><span class="badge" :class="b.expiry<DEMO_DATE?'tone-red':'tone-orange'">{{b.expiry<DEMO_DATE?'Expired':'Check condition'}}</span></div><RouterLink class="text-link spaced" to="/dashboard/inventory">Open inventory</RouterLink></UiPanel>
 <UiPanel title="Closing discount preview" subtitle="Use-by eligible batches only · review physical safety before any sale"><div v-if="candidate" class="detail-body"><select :value="candidate.id" aria-label="Discount product" @change="chosen=($event.target as HTMLSelectElement).value"><option v-for="p in eligible" :key="p.id" :value="p.id">{{p.name}}</option></select><label class="field">Proposed discount · {{discount}}%<input v-model.number="discount" type="range" min="0" max="50"></label><div class="evidence"><div><small>Regular / proposed unit price</small><b>{{money(candidate.price)}} / {{money(price)}}</b></div><div><small>Expected sales / eligible units</small><b>{{expected}} / {{count}}</b></div><div><small>Potential recovery / gross margin</small><b>{{money(expected*price)}} / {{money(expected*(price-candidate.cost))}}</b></div><div><small>Potential waste avoided</small><b>{{number(expected*candidate.weight,2)}} kg</b></div></div><label><input v-model="reviewed" type="checkbox"> I reviewed the batch’s condition and proposed margin.</label><button class="button button-primary" :disabled="!reviewed" @click="discountReview">Save simulated discount review</button></div><p v-else class="empty">No eligible stock near its use-by date.</p></UiPanel></div>
 <div class="grid dashboard-feature"><UiPanel title="Waste log"><DataGrid :rows="list" :columns="wasteCols" :row-key="w=>w.id"><template #weight="{row}">{{number(row.weight,2)}}</template><template #loss="{row}">{{money(row.loss)}}</template></DataGrid></UiPanel><UiPanel title="Highest recorded waste by product"><div v-for="p in byProduct.slice(0,7)" :key="p.key" class="rank-row"><div>{{p.name}}</div><b>{{number(p.value,2)}} kg</b></div></UiPanel></div>
 <UiDialog :open="open" title="Log food waste" description="This removes units from stock and records their cost and weight." @close="open=false"><form class="detail-body" @submit.prevent="log"><label class="field">Product<select name="product" aria-label="Product" required><option value="">Choose product</option><option v-for="p in demo.business.products.filter(p=>stock(demo.business,p.id)>0)" :key="p.id" :value="p.id">{{p.name}} · {{stock(demo.business,p.id)}} on hand</option></select></label><label class="field">Units discarded<input name="quantity" type="number" min="1" required></label><label class="field">Reason<select name="reason"><option v-for="reason in reasons" :key="reason">{{reason}}</option></select></label><button type="submit" class="button button-primary">Record waste</button></form></UiDialog>
 </template>
 <template v-else>
 <PageHeader title="Carbon &amp; Impact" subtitle="Understand how sample resource use and waste translate into estimated emissions." kicker="SUSTAINABILITY INTELLIGENCE"><button class="button button-primary" @click="open=true"><Plus :size="16"/> Record activity</button></PageHeader>
 <div class="grid metrics-four"><MetricCard label="Estimated carbon footprint" :value="number(carbonTotal,1)+' kg CO₂e'" :icon="Cloud"/><MetricCard label="Carbon intensity / ৳1,000 revenue" :value="number(intensity,2)+' kg'" :icon="Leaf"/><MetricCard label="Electricity activity" :value="number(carbonRows.find(r=>r.factor.id==='power')?.activity??0)+' kWh'" :icon="Zap" tone="orange"/><MetricCard label="Water activity" :value="number(carbonRows.find(r=>r.factor.id==='water')?.activity??0)+' m³'" :icon="Droplets" tone="blue"/></div>
 <div class="grid dashboard-feature"><UiPanel title="Emissions by activity" subtitle="Sample activity quantity multiplied by its demo factor"><ShareChart :points="carbonRows.map(r=>({name:r.label,value:r.amount}))" label="Estimated emissions contribution by activity"/></UiPanel><UiPanel title="Illustrative sustainability score" subtitle="Equal-weight average of three demo indicators"><div class="score-number"><Leaf :size="24"/><b>{{number(score)}}</b><small>/ 100</small></div><div v-for="d in dimensions" :key="d.label" class="progress-row"><span>{{d.label}}</span><progress :value="d.value" max="100" :aria-label="d.label"/><b>{{number(d.value)}}</b></div><p class="muted spaced">Waste efficiency is based on waste cost as a share of sales. Carbon intensity uses estimated CO₂e per ৳1,000 of sales.</p></UiPanel></div>
 <UiPanel title="Activity and factor ledger" subtitle="Recorded activity in the synthetic dataset · illustrative, unverified emission factors"><DataGrid :rows="carbonRows" :columns="factorCols" :row-key="r=>r.factor.id" :searchable="false"><template #activity="{row}">{{number(row.activity,2)}} {{row.factor.unit}}</template><template #factor="{row}">{{row.factor.value}} kg CO₂e / {{row.factor.unit}}</template><template #amount="{row}">{{number(row.amount,2)}}</template></DataGrid><p class="muted spaced">Supplier-specific upstream data is missing. The demo factors are illustrative assumptions supplied with IMU.</p></UiPanel>
 <div class="grid two-cols"><UiPanel title="Waste cost and estimated emissions" :subtitle="'Comparison against '+dateLabel(prior.from)+' – '+dateLabel(prior.to)"><div class="evidence"><div><small>Change in recorded waste weight</small><b>{{number(summary.weight-baseline.weight,1)}} kg</b></div><div><small>Change in recorded waste cost</small><b>{{money(summary.loss-baseline.loss)}}</b></div><div><small>Estimated change in waste emissions</small><b>{{number((summary.weight-baseline.weight)*2.5,1)}} kg CO₂e</b></div></div><p class="muted">The comparison uses the preceding period of the same length.</p></UiPanel><UiPanel title="Potential SDG alignment" subtitle="Illustrative areas of contribution"><div v-for="[goal,label,detail] in [['SDG 12','Responsible Consumption and Production','Record and prevent food waste.'],['SDG 13','Climate Action','Review activity-based emissions estimates.'],['SDG 8','Decent Work and Economic Growth','Track the cost of waste and improve resource efficiency.']]" :key="goal" class="rank-row"><span class="badge tone-green">{{goal}}</span><div><strong>{{label}}</strong><small>{{detail}}</small></div></div></UiPanel></div>
 <UiDialog :open="open" title="Record resource activity" description="Add a synthetic activity record for this demo business." @close="open=false"><form class="detail-body" @submit.prevent="addResource"><label class="field">Resource<select v-model="resource" aria-label="Resource type"><option v-for="f in factors.filter(f=>f.id!=='waste')" :key="f.id" :value="f.id">{{f.label}} ({{f.unit}})</option></select></label><label class="field">Quantity<input name="quantity" type="number" min=".01" step=".01" required></label><label class="field">Activity date<input name="date" type="date" :value="DEMO_DATE" required></label><button type="submit" class="button button-primary">Record activity</button></form></UiDialog>
 </template>
</template>
