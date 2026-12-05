<script setup lang="ts">
import { computed, ref } from 'vue';
import { Bell, Cable, CalendarDays, CloudSun, FileSpreadsheet, Globe2, MapPin, Settings2, Shield, Sparkles, Truck, Wallet } from '@lucide/vue';
import { plans } from '@/lib/plans';
import { downloadCsv } from '@/lib/format';
import { useDemo } from '@/lib/demo';
import { notify, theme } from '@/lib/ui';
import PageHeader from '@/components/PageHeader.vue';
import UiPanel from '@/components/UiPanel.vue';
import UiDialog from '@/components/UiDialog.vue';
import CsvPreview from '@/components/CsvPreview.vue';
defineProps<{mode:'notifications'|'integrations'|'settings'|'billing'}>();
const demo=useDemo(),choice=ref(''),category=ref('All'),priority=ref('All'),unread=ref(false),integration=ref(''),filter=ref('All'),confirm=ref(false);
const integrations=[
 {id:'pos',name:'POS import',category:'POS',icon:Wallet,description:'Preview sales records from an exported point-of-sale file.',demo:true},
 {id:'csv',name:'Spreadsheets',category:'Imports',icon:FileSpreadsheet,description:'Preview CSV records before a future import.',demo:true},
 {id:'accounting',name:'Accounting exports',category:'Accounting',icon:Wallet,description:'Review the structure of exportable financial summaries.',demo:true},
 {id:'weather',name:'Local weather',category:'Weather',icon:CloudSun,description:'Explore synthetic weather context from the forecasting dataset.',demo:true},
 {id:'calendar',name:'Events calendar',category:'Calendar',icon:CalendarDays,description:'Use the demo calendar of holidays and local events.',demo:true},
 {id:'maps',name:'Area context',category:'Maps',icon:MapPin,description:'Preview simple neighborhood assumptions for the business.',demo:false},
 {id:'supplier',name:'Supplier catalog sync',category:'Suppliers',icon:Truck,description:'Preview a future supplier availability feed.',demo:false},
 {id:'ai',name:'AI service adapter',category:'AI',icon:Sparkles,description:'Preview the mock advisor service integration point.',demo:false},
];
const selected=computed(()=>integrations.find(i=>i.id===integration.value));
const rows=computed(()=>demo.business.notifications.filter(n=>(category.value==='All'||n.category===category.value)&&(priority.value==='All'||n.priority===priority.value)&&(!unread.value||!n.read)));
function markAll(){demo.update(d=>({...d,notifications:d.notifications.map(n=>({...n,read:true}))}));notify('All notifications marked as read');}
function mark(key:string){demo.update(d=>({...d,notifications:d.notifications.map(n=>n.id===key?{...n,read:!n.read}:n)}));}
function toggleConnection(key:string){
 const connected=demo.business.connections.includes(key);
 demo.update(d=>({...d,connections:connected?d.connections.filter(c=>c!==key):[...d.connections,key]}));notify(connected?'Demo connection removed':'Demo integration connected');
}
function plan(){demo.update(d=>({...d,plan:choice.value}));choice.value='';notify('Demo subscription updated');}
function reset(){demo.reset();confirm.value=false;notify('Demo records reset');}
function save(event:SubmitEvent){
 const f=new FormData(event.currentTarget as HTMLFormElement);
 const name=String(f.get('business')).trim(),owner=String(f.get('owner')).trim(),area=String(f.get('area')).trim();
 if(!name||!owner||!area)return;
 demo.update(d=>({...d,business:{...d.business,name,owner,area},hours:String(f.get('hours'))}));notify('Business profile saved');
}
function exportProducts(){downloadCsv('imu-business-data',['SKU','Product','Cost BDT','Price BDT'],demo.business.products.map(p=>[p.sku,p.name,p.cost,p.price]));}
</script>
<template>
 <template v-if="mode==='billing'"><PageHeader title="Subscription" subtitle="Compare IMU capabilities and try simulated plan changes."><span class="badge tone-demo">Billing preview</span></PageHeader>
 <div class="grid three-cols"><UiPanel v-for="p in plans" :key="p.name" :title="p.name" :subtitle="p.summary"><template #actions><span v-if="demo.business.plan===p.name" class="badge tone-green">Active</span></template><p class="muted">Pricing to be announced</p><ul class="feature-list"><li v-for="f in p.features" :key="f">{{f}}</li></ul><button class="button" :class="p.name===demo.business.plan?'button-outline':'button-primary'" :disabled="p.name===demo.business.plan" @click="choice=p.name">{{p.name===demo.business.plan?'Current demo plan':'Select '+p.name}}</button></UiPanel></div>
 <UiDialog :open="!!choice" :title="'Switch to '+choice+'?'" description="This only updates the plan label in your browser." @close="choice=''"><button class="button button-primary" @click="plan">Confirm demo change</button></UiDialog></template>
 <template v-else-if="mode==='notifications'"><PageHeader title="Notifications" subtitle="Review demand changes, stock alerts, and activity from the demo workspaces."><button class="button button-outline" @click="markAll">Mark all as read</button></PageHeader>
 <UiPanel title="Activity inbox" :subtitle="demo.business.notifications.filter(n=>!n.read).length+' unread'"><div class="filter-row"><select v-model="category" aria-label="Notification category"><option>All</option><option v-for="c in new Set(demo.business.notifications.map(n=>n.category))" :key="c">{{c}}</option></select><select v-model="priority" aria-label="Notification priority"><option>All</option><option>High</option><option>Medium</option><option>Low</option></select><label><input v-model="unread" type="checkbox"> Unread only</label></div>
  <div v-for="n in rows" :key="n.id" class="rank-row"><span class="tile" :class="n.read?'tone-neutral':'tone-green'"><Bell :size="16"/></span><div><strong>{{n.title}}</strong><small>{{n.detail}}</small><RouterLink class="text-link" :to="'/dashboard/'+n.link">Open workspace</RouterLink></div><span class="badge" :class="n.priority==='High'?'tone-orange':'tone-neutral'">{{n.priority}}</span><button class="button button-outline button-small" @click="mark(n.id)">{{n.read?'Mark unread':'Mark read'}}</button></div><p v-if="!rows.length" class="empty">No notifications match these filters.</p></UiPanel>
 <UiPanel title="Notification preferences"><label><input v-model="demo.preferences.notifications" type="checkbox" @change="demo.save()"> Enable in-app notification preference</label></UiPanel></template>
 <template v-else-if="mode==='integrations'"><PageHeader title="Integrations" subtitle="Explore file imports, contextual data sources and future connections."><span class="badge tone-demo">Simulated connections</span></PageHeader>
 <div class="filter-row"><select v-model="filter" aria-label="Integration category"><option>All</option><option v-for="c in integrations.map(i=>i.category)" :key="c">{{c}}</option></select></div>
 <div class="grid three-cols"><UiPanel v-for="i in integrations.filter(i=>filter==='All'||i.category===filter)" :key="i.id" :title="i.name" :subtitle="i.category"><template #actions><span class="tile tone-purple"><component :is="i.icon" :size="17"/></span></template><p>{{i.description}}</p><div class="form-actions spaced"><span class="badge" :class="demo.business.connections.includes(i.id)?'tone-green':'tone-neutral'">{{demo.business.connections.includes(i.id)?'Demo connected':i.demo?'Demo available':'Future integration'}}</span><button class="button button-outline button-small" @click="integration=i.id">Configure</button></div></UiPanel></div>
 <UiDialog :open="!!selected" :title="selected?.name??'Integration'" :description="selected?.description" @close="integration=''"><div v-if="selected" class="detail-body"><span class="badge tone-blue"><Cable :size="14"/> Documentation preview</span><p>{{selected.demo?'In a production integration, an authorized connector would validate source records before an import. This demo saves the connection preference locally.':'This catalog entry previews a future connection. The current application uses the typed mock data and service layer.'}}</p><CsvPreview v-if="selected.id==='csv'"/><button v-if="selected.demo" class="button button-primary" @click="toggleConnection(selected.id)">{{demo.business.connections.includes(selected.id)?'Disconnect demo':'Connect demo'}}</button></div></UiDialog></template>
 <template v-else><PageHeader title="Settings" subtitle="Manage this demo business, browser preferences, and local records." kicker="WORKSPACE MANAGEMENT"><Settings2 :size="16"/></PageHeader>
 <div class="grid two-cols">
  <UiPanel title="Business and user profile"><form :key="demo.business.business.id+'-'+demo.business.business.name" class="form-grid" @submit.prevent="save"><label class="field">Business name<input name="business" required maxlength="60" :value="demo.business.business.name"></label><label class="field">Owner name<input name="owner" required maxlength="50" :value="demo.business.business.owner"></label><label class="field">Business area<input name="area" required maxlength="65" :value="demo.business.business.area"></label><label class="field">Operating hours<input name="hours" maxlength="45" :value="demo.business.hours"></label><button type="submit" class="button button-primary">Save profile</button></form></UiPanel>
  <UiPanel title="Localization and appearance"><template #actions><Globe2 :size="16"/></template><div class="form-grid"><label class="field">Currency<input value="BDT · Bangladeshi taka" readonly></label><label class="field">Timezone<input value="Asia/Dhaka" readonly></label><label class="field">Language<select v-model="demo.preferences.language" aria-label="Workspace language" @change="demo.save()"><option value="en">English</option><option value="bn">বাংলা</option></select></label><label class="field">Theme<select v-model="theme" aria-label="Workspace theme"><option value="light">Light</option><option value="dark">Dark</option><option value="system">System</option></select></label></div></UiPanel>
  <UiPanel title="Notification and privacy preferences"><template #actions><Shield :size="16"/></template><div class="detail-body"><label><input v-model="demo.preferences.notifications" type="checkbox" @change="demo.save()"> Enable in-app notification preference</label><label><input v-model="demo.preferences.privacy" type="checkbox" @change="demo.save()"> Prefer anonymous aggregates for future sharing</label><p class="muted">Your demo records are stored in this browser.</p></div></UiPanel>
  <UiPanel title="Team, roles, and subscription" subtitle="Team and access management preview"><div class="rank-row"><div><strong>{{demo.business.business.owner}}</strong><small>Business owner · sample profile</small></div><span class="badge tone-neutral">Owner</span></div><RouterLink to="/dashboard/billing" class="text-link spaced">Manage demo subscription</RouterLink></UiPanel>
  <UiPanel title="Environmental assumptions" subtitle="Activity-based estimates, using illustrative emission factors"><RouterLink class="text-link" to="/dashboard/sustainability">Review the emission factor ledger</RouterLink></UiPanel>
  <UiPanel title="Manage demo data"><div class="form-actions"><button class="button button-outline" @click="exportProducts">Export product CSV</button><CsvPreview/><button type="button" class="button button-outline" @click="confirm=true">Reset demo data</button></div><RouterLink to="/onboarding" class="text-link spaced">Open onboarding</RouterLink></UiPanel>
 </div>
 <UiDialog :open="confirm" title="Reset demo data?" description="This clears changes across all sample businesses and restores the original records in this browser." @close="confirm=false"><div class="form-actions"><button class="button button-outline" @click="confirm=false">Cancel</button><button class="button button-primary" @click="reset">Reset all demo records</button></div></UiDialog></template>
</template>
