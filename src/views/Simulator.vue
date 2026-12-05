<script setup lang="ts">
import { computed, ref } from 'vue';
import { ArrowRight, Printer, RotateCcw, Save, SlidersHorizontal } from '@lucide/vue';
import { simulate } from '@/lib/calculations';
import { money, number } from '@/lib/format';
import { useDemo } from '@/lib/demo';
import { id } from '@/lib/services';
import { notify } from '@/lib/ui';
import type { ScenarioInput } from '@/lib/types';
import PageHeader from '@/components/PageHeader.vue';
import UiPanel from '@/components/UiPanel.vue';
import TrendChart from '@/components/TrendChart.vue';
import WaterfallChart from '@/components/WaterfallChart.vue';
const fields:{key:keyof ScenarioInput;label:string;max:number;step:number;unit:string}[]=[
 {key:'produced',label:'Production quantity',max:500,step:1,unit:'units'},{key:'purchased',label:'Purchasing quantity',max:250,step:1,unit:'units'},
 {key:'price',label:'Selling price',max:1500,step:1,unit:'৳'},{key:'cost',label:'Unit input cost',max:1000,step:1,unit:'৳'},
 {key:'discount',label:'Discount',max:100,step:1,unit:'%'},{key:'hours',label:'Operating hours',max:24,step:.5,unit:'hours'},
 {key:'demand',label:'Estimated demand',max:600,step:1,unit:'units'},{key:'energy',label:'Electricity consumption',max:100,step:.5,unit:'kWh'},
 {key:'wasteRate',label:'Unsold share discarded',max:100,step:1,unit:'%'},
];
const metrics:{key:keyof ReturnType<typeof simulate>;label:string;currency?:boolean;unit?:string}[]=[
 {key:'revenue',label:'Expected revenue',currency:true},{key:'gross',label:'Expected gross profit',currency:true},{key:'contribution',label:'Scenario operating contribution',currency:true},
 {key:'operating',label:'Expected operating costs',currency:true},{key:'units',label:'Expected units sold',unit:'units'},{key:'unsold',label:'Expected unsold inventory',unit:'units'},
 {key:'waste',label:'Expected discarded weight',unit:'kg'},{key:'emissions',label:'Estimated carbon footprint',unit:'kg CO₂e'},{key:'capital',label:'Inventory capital required',currency:true},
];
const demo=useDemo(),product=ref(''),override=ref<ScenarioInput>(),name=ref(''),compare=ref('');
const products=computed(()=>demo.business.products.filter(p=>!p.archived));
const p=computed(()=>products.value.find(p=>p.id===product.value)??products.value[0]);
const baseline=computed<ScenarioInput>(()=>({produced:140,purchased:10,price:p.value?.price??0,cost:p.value?.cost??0,discount:0,hours:8,demand:123,energy:14,wasteRate:38}));
const input=computed(()=>override.value??baseline.value);
const normal=computed(()=>simulate(baseline.value,p.value?.weight??0));
const projected=computed(()=>simulate(input.value,p.value?.weight??0));
const saved=computed(()=>demo.business.scenarios.find(s=>s.id===compare.value));
const savedOutput=computed(()=>saved.value?simulate(saved.value.input,demo.business.products.find(p=>p.id===saved.value?.product)?.weight??0):null);
const best=computed(()=>simulate({...input.value,demand:Math.ceil(input.value.demand*1.15)},p.value?.weight??0));
const worst=computed(()=>simulate({...input.value,demand:Math.floor(input.value.demand*.85)},p.value?.weight??0));
const change=computed(()=>projected.value.contribution-normal.value.contribution);
function adjust(key:keyof ScenarioInput,max:number,event:Event){override.value={...input.value,[key]:Math.min(max,Math.max(0,(event.target as HTMLInputElement).valueAsNumber||0))};}
function format(value:number,currency?:boolean,unit?:string){return currency?money(value):number(value,1)+(unit?' '+unit:'');}
function save(){
 if(!name.value.trim()||!p.value)return;
 const key=id('SC'),record={id:key,name:name.value.trim(),product:p.value.id,input:{...input.value}};
 demo.update(d=>({...d,scenarios:[...d.scenarios,record]}));name.value='';compare.value=key;notify('Scenario saved');
}
const print=()=>window.print();
</script>
<template>
 <PageHeader title="What-If Simulator" subtitle="Compare production, pricing, costs and waste before making a decision." kicker="SCENARIO LAB"><button type="button" class="button button-outline" @click="print"><Printer :size="16"/> Print scenario</button><button class="button button-primary" type="button" @click="override=undefined"><RotateCcw :size="16"/> Reset to baseline</button></PageHeader>
 <div v-if="!p" class="empty">Add an active product in Inventory to begin.</div>
 <template v-else>
 <div class="grid dashboard-feature"><UiPanel title="Scenario results" subtitle="Illustrative one-day model · amounts in BDT"><template #actions><span class="badge tone-demo">Hypothetical</span></template>
  <div class="scenario-callout"><span class="tile tone-green"><ArrowRight :size="19"/></span><div><strong>{{money(Math.abs(change))}} {{change>=0?'higher':'lower'}} operating contribution</strong><small>Compared with the default inputs for {{p.name}}.</small></div></div>
  <div class="table-scroll"><table class="simple-table"><thead><tr><th>Outcome</th><th>Baseline</th><th>Scenario</th><th v-if="savedOutput">{{saved?.name}}</th></tr></thead><tbody><tr v-for="m in metrics" :key="m.key"><th>{{m.label}}</th><td>{{format(normal[m.key],m.currency,m.unit)}}</td><td><b>{{format(projected[m.key],m.currency,m.unit)}}</b></td><td v-if="savedOutput">{{format(savedOutput[m.key],m.currency,m.unit)}}</td></tr></tbody></table></div>
  <TrendChart class="spaced" :height="210" currency :points="metrics.filter(m=>['revenue','gross','operating','contribution'].includes(m.key)).map(m=>({label:m.key==='contribution'?'Contribution':m.label.replace('Expected ',''),baseline:normal[m.key],scenario:projected[m.key]}))" :lines="[{key:'baseline',name:'Baseline',type:'bar',color:'var(--chart-blue)'},{key:'scenario',name:'Scenario',type:'bar',color:'var(--chart-green)'}]"/>
 </UiPanel>
 <UiPanel class="no-print" title="Scenario inputs" subtitle="Changes update results immediately"><template #actions><SlidersHorizontal :size="17"/></template><label class="field">Product<select :value="p.id" aria-label="Scenario product" @change="product=($event.target as HTMLSelectElement).value;override=undefined"><option v-for="item in products" :key="item.id" :value="item.id">{{item.name}}</option></select></label>
  <div class="filter-row spaced"><button class="button button-outline button-small" @click="override={...baseline,produced:119}">Lean production</button><button class="button button-outline button-small" @click="override={...baseline,discount:15,demand:145}">Closing discount</button><button class="button button-outline button-small" @click="override={...baseline,produced:170,demand:160}">Busy weekend</button></div>
  <div class="slider-stack"><div v-for="f in fields" :key="f.key" class="slider-field"><span>{{f.label}} <small>{{f.unit}}</small></span><input :aria-label="f.label+' slider'" type="range" min="0" :max="f.max" :step="f.step" :value="input[f.key]" @input="adjust(f.key,f.max,$event)"><input :aria-label="f.label" type="number" min="0" :max="f.max" :step="f.step" :value="input[f.key]" @input="adjust(f.key,f.max,$event)"></div></div>
 </UiPanel></div>
 <div class="grid two-cols"><UiPanel title="Demand sensitivity" subtitle="Operating contribution if actual demand varies by 15%"><div class="evidence"><div><small>Lower demand</small><b>{{money(worst.contribution)}}</b></div><div><small>Current assumption</small><b>{{money(projected.contribution)}}</b></div><div><small>Higher demand</small><b>{{money(best.contribution)}}</b></div></div><p class="muted">Unsold stock stays in inventory unless discarded. Contribution subtracts the cost of all units acquired, plus labor and electricity.</p></UiPanel>
 <UiPanel title="Saved scenarios" subtitle="Stored in this browser"><form class="form-actions" @submit.prevent="save"><input v-model="name" aria-label="Scenario name" required maxlength="45" placeholder="Scenario name"><button class="button button-primary" type="submit"><Save :size="15"/> Save scenario</button></form><div class="spaced"><select v-model="compare" aria-label="Compare saved scenario"><option value="">Choose saved scenario</option><option v-for="s in demo.business.scenarios" :key="s.id" :value="s.id">{{s.name}}</option></select></div><div class="spaced"><span class="badge tone-orange">Demo emission factors · 0.59 kg CO₂e/kWh and 2.5 kg CO₂e/kg discarded</span></div></UiPanel></div>
 <UiPanel title="What changed operating contribution?" subtitle="Revenue, stock capital and operating cost effects relative to the baseline"><WaterfallChart currency :start="{label:'Baseline',value:normal.contribution}" :end="{label:'Scenario',value:projected.contribution}" :steps="[{label:'Revenue',value:projected.revenue-normal.revenue},{label:'Stock capital',value:normal.capital-projected.capital},{label:'Operating costs',value:normal.operating-projected.operating}]"/></UiPanel>
 </template>
</template>
