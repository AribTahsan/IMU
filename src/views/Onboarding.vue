<script setup lang="ts">
import { reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ArrowLeft, ArrowRight, Check, Store } from '@lucide/vue';
import { businesses } from '@/lib/seed';
import { useDemo } from '@/lib/demo';
import { notify } from '@/lib/ui';
import ImuBrand from '@/components/ImuBrand.vue';
import UiPanel from '@/components/UiPanel.vue';
import CsvPreview from '@/components/CsvPreview.vue';
const steps=['Business information','Business type','Business location','Operating hours','Products and categories','Existing sales and inventory','Business objectives','Dashboard personalization'];
const types=['Bakery','Grocery','Restaurant','Café','Food cart','Other retail business'];
const goals=['Improve profitability','Reduce food waste','Predict demand','Optimize inventory','Reduce energy costs','Track carbon footprint'];
const demo=useDemo(),router=useRouter(),step=ref(0),summary=ref(false),message=ref('');
const profile=reactive({name:'',owner:'',type:'Bakery',area:'',open:'08:00',close:'21:00',category:'',products:'',source:'Sample records',goals:[] as string[],focus:'Business performance'});
function sample(){
 Object.assign(profile,{name:'Green Crust Bakery',owner:'Ayesha Rahman',type:'Bakery',area:'Dhanmondi, Dhaka',open:'08:00',close:'21:00',category:'Bread and pastries',products:'White bread, Butter croissant',source:'Sample records',goals:['Predict demand','Reduce food waste'],focus:'Business performance'});
 message.value='';
}
function next(){
 message.value='';
 if(step.value===0&&(!profile.name.trim()||!profile.owner.trim())){message.value='Enter a business and owner name.';return;}
 if(step.value===2&&!profile.area.trim()){message.value='Enter an area or neighborhood.';return;}
 if(step.value===3&&profile.open>=profile.close){message.value='Closing time must be after opening time.';return;}
 if(step.value===6&&!profile.goals.length){message.value='Choose at least one business objective.';return;}
 if(step.value===7)summary.value=true;else step.value++;
}
function finish(){
 const selected=businesses.find(b=>b.kind===profile.type)??businesses[0];
 demo.select(selected.id);
 demo.update(d=>({...d,business:{...d.business,name:profile.name.trim(),owner:profile.owner.trim(),kind:profile.type,area:profile.area.trim()},hours:profile.open+'–'+profile.close}),selected.id);
 try{localStorage.setItem('imu-onboarding-'+selected.id,JSON.stringify(profile));}catch{/* application profile still available */}
 demo.setRange(profile.focus==='Inventory and waste'?14:30);notify('Demo workspace ready');void router.push('/dashboard');
}
</script>
<template><div class="onboarding"><header class="public-nav"><ImuBrand/><span class="badge tone-demo">Demo mode</span><RouterLink to="/dashboard" class="button button-outline">Open sample workspace</RouterLink></header>
 <main class="onboarding-grid"><aside><span class="tile tone-green"><Store :size="18"/></span><h2>Set up your workspace</h2><p class="muted">Personalize the sample business in eight steps.</p><ol class="onboarding-steps"><li v-for="(name,i) in steps" :key="name" :class="{current:step===i&&!summary}"><span><Check v-if="i<step||summary" :size="14"/><template v-else>{{i+1}}</template></span>{{name}}</li></ol><button class="button button-outline" type="button" @click="sample">Load sample profile</button></aside>
 <UiPanel class="onboarding-panel" :title="summary?'Review your demo workspace':steps[step]" :subtitle="summary?'Confirm the profile before opening the Command Center.':'Step '+(step+1)+' of '+steps.length">
  <progress class="onboarding-progress" max="8" :value="summary?8:step+1" aria-label="Onboarding progress"/>
  <div v-if="summary" class="detail-body"><h3>{{profile.name}}</h3><p>{{profile.owner}} · {{profile.type}} · {{profile.area}}</p><p>{{profile.open}}–{{profile.close}} · {{profile.source}}</p><p>{{profile.category||'Sample product categories'}} · {{profile.focus}}</p><div class="form-actions"><span v-for="goal in profile.goals" :key="goal" class="badge tone-green">{{goal}}</span></div><p class="muted">Product and source choices are saved as onboarding preferences. Add stock and products in Inventory.</p><div class="form-actions"><button class="button button-outline" type="button" @click="summary=false">Back</button><button class="button button-primary" type="button" @click="finish">Open demo dashboard<ArrowRight :size="16"/></button></div></div>
  <form v-else class="detail-body" @submit.prevent="next">
   <template v-if="step===0"><label class="field">Business name<input v-model="profile.name" required maxlength="60"></label><label class="field">Owner name<input v-model="profile.owner" required maxlength="50"></label></template>
   <div v-else-if="step===1" class="choice-grid"><label v-for="type in types" :key="type"><input v-model="profile.type" type="radio" :value="type">{{type}}</label></div>
   <label v-else-if="step===2" class="field">Area or neighborhood<input v-model="profile.area" required maxlength="65" placeholder="Dhanmondi, Dhaka"></label>
   <div v-else-if="step===3" class="form-grid"><label class="field">Opening time<input v-model="profile.open" type="time" required></label><label class="field">Closing time<input v-model="profile.close" type="time" required></label></div>
   <template v-else-if="step===4"><label class="field">Primary product category<input v-model="profile.category" placeholder="Bread and pastries"></label><label class="field">Product names<textarea v-model="profile.products" placeholder="White bread, Butter croissant"/></label></template>
   <template v-else-if="step===5"><div class="choice-grid"><label v-for="source in ['Sample records','Manual entry','CSV preview']" :key="source"><input v-model="profile.source" type="radio" :value="source">{{source}}</label></div><CsvPreview v-if="profile.source==='CSV preview'"/><p v-if="profile.source==='Manual entry'" class="muted">Add demo records through Inventory and Sales &amp; POS after setup.</p></template>
   <div v-else-if="step===6" class="choice-grid"><label v-for="goal in goals" :key="goal"><input v-model="profile.goals" type="checkbox" :value="goal">{{goal}}</label></div>
   <label v-else class="field">Workspace focus<select v-model="profile.focus"><option>Business performance</option><option>Inventory and waste</option><option>Demand planning</option></select></label>
   <p v-if="message" class="negative" role="alert">{{message}}</p><div class="form-actions"><button type="button" class="button button-outline" :disabled="step===0" @click="step--;message=''"><ArrowLeft :size="15"/> Back</button><button type="submit" class="button button-primary">{{step===7?'Review setup':'Continue'}}<ArrowRight :size="15"/></button></div>
  </form>
 </UiPanel></main></div></template>
