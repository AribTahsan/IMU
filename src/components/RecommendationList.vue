<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { ArrowUpRight, Zap } from '@lucide/vue';
import { useDemo } from '@/lib/demo';
import { dateLabel, DEMO_DATE, money } from '@/lib/format';
import { id } from '@/lib/services';
import { statuses, type RecommendationStatus } from '@/lib/types';
import { notify } from '@/lib/ui';
import UiDialog from './UiDialog.vue';
const props=defineProps<{limit?:number;compact?:boolean}>();
const demo=useDemo(),route=useRoute();
const selected=ref(''),category=ref('All'),status=ref('All'),order=ref('Priority');
watch(()=>route.query.item,item=>{selected.value=typeof item==='string'?item:'';},{immediate:true});
const active=computed(()=>demo.business.recommendations.find(r=>r.id===selected.value));
const rows=computed(()=>demo.business.recommendations.filter(r=>(category.value==='All'||category.value===r.category)&&(status.value==='All'||status.value===r.status)).sort((a,b)=>order.value==='Potential value'?b.impact-a.impact:order.value==='Newest'?b.date.localeCompare(a.date):['High','Medium','Low'].indexOf(a.priority)-['High','Medium','Low'].indexOf(b.priority)).slice(0,props.limit));
function update(value:RecommendationStatus){
 const current=active.value;if(!current)return;
 demo.update(d=>({...d,recommendations:d.recommendations.map(r=>r.id===current.id?{...r,status:value}:r),activity:[{id:id('ACT'),label:current.title+' · '+value,date:DEMO_DATE},...d.activity]}));
 notify('Recommendation '+value.toLowerCase());
}
</script>
<template>
 <div v-if="!compact" class="filter-row"><select v-model="status" aria-label="Recommendation status"><option>All</option><option v-for="s in statuses" :key="s">{{s}}</option></select><select v-model="category" aria-label="Recommendation category"><option>All</option><option v-for="s in new Set(demo.business.recommendations.map(r=>r.category))" :key="s">{{s}}</option></select><select v-model="order" aria-label="Sort recommendations"><option>Priority</option><option>Potential value</option><option>Newest</option></select></div>
 <div class="stack-list"><button v-for="item in rows" :key="item.id" type="button" class="rank-row row-button" @click="selected=item.id"><span class="tile" :class="item.priority==='High'?'tone-orange':'tone-purple'"><Zap :size="16"/></span><div><strong>{{item.title}}</strong><small>{{item.category}} · {{item.status}}<template v-if="!compact"> · {{dateLabel(item.date)}}</template></small></div><span class="badge" :class="item.priority==='High'?'tone-orange':'tone-neutral'">{{item.priority}}</span><b>{{money(item.impact)}}</b><ArrowUpRight :size="15"/></button><div v-if="!rows.length" class="empty">No records match these filters.</div></div>
 <UiDialog :open="!!active" :title="active?.title??'Recommendation'" :description="active?active.category+' · '+active.priority+' priority':undefined" drawer @close="selected=''"><div v-if="active" class="detail-body"><span class="badge tone-demo">Estimated opportunity</span><p>{{active.reason}}</p><div class="evidence"><div><small>Potential financial impact</small><b>{{money(active.impact)}}</b></div><div><small>Simulated confidence</small><b>{{active.confidence}}%</b></div><div v-if="active.carbon"><small>Estimated CO₂e avoided</small><b>{{active.carbon}} kg</b></div></div><RouterLink :to="'/dashboard/'+active.link" class="text-link">Review supporting data <ArrowUpRight :size="14"/></RouterLink><label class="field">Status<select :value="active.status" aria-label="Update status" @change="update(($event.target as HTMLSelectElement).value as RecommendationStatus)"><option v-for="s in statuses" :key="s">{{s}}</option></select></label><div class="form-actions"><button class="button button-primary" type="button" @click="update('Accepted')">Accept</button><button class="button button-outline" type="button" @click="update('Scheduled')">Postpone</button><button class="button button-outline" type="button" @click="update('Dismissed')">Dismiss</button></div></div></UiDialog>
</template>
