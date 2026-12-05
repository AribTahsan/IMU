<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ArrowUpRight, Bell, CalendarDays, ChevronDown, ChevronRight, Command, Globe2, Menu, Moon, Search, Sparkles, Store, Sun, FlaskConical } from '@lucide/vue';
import { dateLabel } from '@/lib/format';
import { findPage, pages, route } from '@/lib/navigation';
import { useDemo } from '@/lib/demo';
import { theme } from '@/lib/ui';
import SidebarMenu from './SidebarMenu.vue';
import UiDialog from './UiDialog.vue';
import AdvisorChat from './AdvisorChat.vue';
const demo=useDemo(),current=useRoute(),router=useRouter();
const slug=computed(()=>current.path.split('/')[2]??''),page=computed(()=>findPage(slug.value));
const language=computed(()=>demo.preferences.language);
const title=computed(()=>language.value==='bn'?page.value.bn:page.value.name);
const initials=computed(()=>demo.business.business.owner.split(' ').map(n=>n[0]).slice(0,2).join(''));
const unread=computed(()=>demo.business.notifications.filter(n=>!n.read).length);
const search=ref(false),ask=ref(false),mobile=ref(false),query=ref(''),cursor=ref(0);
const rangeFrom=ref(demo.from),rangeTo=ref(demo.to);
watch(()=>[demo.from,demo.to],()=>{rangeFrom.value=demo.from;rangeTo.value=demo.to;});
watch(query,()=>{cursor.value=0;});
watch(()=>current.path,()=>{mobile.value=false;document.title=title.value+' · IMU';},{immediate:true});
const results=computed(()=>{
 const term=query.value.toLowerCase().trim(),business=demo.business;
 const list=[...pages.map(p=>({id:'page-'+p.slug,name:language.value==='bn'?p.bn:p.name,type:'Workspace',path:route(p.slug)})),
 ...business.products.filter(p=>!p.archived).map(p=>({id:p.id,name:p.name+' · '+p.sku,type:'Product',path:'/dashboard/inventory?item='+p.id})),
 ...business.recommendations.map(r=>({id:r.id,name:r.title,type:'Recommendation',path:'/dashboard/recommendations?item='+r.id})),
 ...business.reports.map(r=>({id:r.id,name:r.type+' · '+r.date,type:'Report',path:'/dashboard/reports?item='+r.id}))];
 if(term)list.push(...business.transactions.filter(t=>t.id.toLowerCase().includes(term)).slice(-12).reverse().map(t=>({id:t.id,name:t.id+' · '+t.method,type:'Transaction',path:'/dashboard/sales?item='+t.id})));
 return list.filter(x=>(x.name+' '+x.type).toLowerCase().includes(term)).slice(0,11);
});
function keydown(event:KeyboardEvent){
 if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'){event.preventDefault();search.value=!search.value;}
}
function openAdvisor(){ask.value=true;}
onMounted(()=>{window.addEventListener('keydown',keydown);window.addEventListener('imu:ask',openAdvisor);});
onUnmounted(()=>{window.removeEventListener('keydown',keydown);window.removeEventListener('imu:ask',openAdvisor);});
function go(path?:string){if(path){search.value=false;query.value='';void router.push(path);}}
</script>
<template>
 <div class="shell" :class="{rail:demo.collapsed}">
  <a class="skip-link" href="#main-content">Skip to content</a>
  <div class="desktop-sidebar"><SidebarMenu :slug="slug"/></div>
  <div class="main-shell"><header class="topbar">
   <button type="button" class="button button-icon button-ghost mobile-toggle" aria-label="Open workspace menu" @click="mobile=true"><Menu :size="20"/></button>
   <div class="breadcrumbs"><RouterLink to="/dashboard">Workspace</RouterLink><ChevronRight :size="13"/><strong>{{title}}</strong></div>
   <button type="button" aria-label="Global search" class="global-search" @click="search=true"><Search :size="16"/><span>{{language==='bn'?'খুঁজুন…':'Search anything…'}}</span><kbd><Command :size="11"/> K</kbd></button>
   <div class="top-actions">
    <details class="menu business-menu"><summary class="top-control" aria-label="Switch business or branch"><Store :size="16"/><span>{{demo.branch}}</span><ChevronDown :size="13"/></summary><div class="menu-pop"><b>Demo businesses</b><button v-for="data in demo.data" :key="data.business.id" type="button" @click="demo.select(data.business.id)">{{data.business.name}} {{data.business.id===demo.active?'✓':''}}</button><b>Branch view · shared demo records</b><button v-for="branch in ['Main branch','All branches']" :key="branch" type="button" @click="demo.branch=branch;demo.save()">{{branch}} {{demo.branch===branch?'✓':''}}</button></div></details>
    <details class="menu range-menu"><summary class="top-control" aria-label="Date range"><CalendarDays :size="16"/><span>{{dateLabel(demo.from,language)}} – {{dateLabel(demo.to,language)}}</span><ChevronDown :size="13"/></summary><div class="menu-pop date-pop"><b>Date range · Asia/Dhaka</b><button v-for="days in [7,14,30,90]" :key="days" @click="demo.setRange(days)">Last {{days}} days {{demo.days===days?'✓':''}}</button><form @submit.prevent="demo.setRange(0,rangeFrom,rangeTo)"><label class="field">From<input v-model="rangeFrom" type="date" required></label><label class="field">Through<input v-model="rangeTo" type="date" :min="rangeFrom" required></label><button class="button button-primary button-small">Apply dates</button></form></div></details>
    <button class="button button-primary button-small top-ask" type="button" aria-label="Ask IMU" @click="openAdvisor"><Sparkles :size="15"/><span>{{language==='bn'?'আইএমইউকে জিজ্ঞাসা করুন':'Ask IMU'}}</span></button>
    <RouterLink class="top-icon notice-icon" to="/dashboard/notifications" :aria-label="'Notifications, '+unread+' unread'"><Bell :size="18"/><i v-if="unread"/></RouterLink>
    <details class="menu"><summary class="top-icon" aria-label="Theme"><Moon v-if="theme==='dark'" :size="17"/><Sun v-else :size="17"/></summary><div class="menu-pop"><b>Appearance</b><button type="button" @click="theme='light'">Light</button><button type="button" @click="theme='dark'">Dark</button><button type="button" @click="theme='system'">System</button></div></details>
    <details class="menu"><summary class="top-icon" aria-label="Language"><Globe2 :size="17"/></summary><div class="menu-pop"><b>Language</b><button type="button" @click="demo.preferences.language='en';demo.save()">English</button><button type="button" @click="demo.preferences.language='bn';demo.save()">বাংলা</button></div></details>
    <details class="menu profile-menu"><summary class="avatar" aria-label="User menu">{{initials}}</summary><div class="menu-pop"><b>{{demo.business.business.owner}}</b><RouterLink to="/dashboard/settings">Profile settings</RouterLink><RouterLink to="/dashboard/billing">Subscription</RouterLink><RouterLink to="/login">Leave demo</RouterLink></div></details>
   </div>
  </header><main id="main-content" class="main-content"><RouterView v-slot="{Component}"><component :is="Component" :key="current.fullPath+'-'+demo.active"/></RouterView></main><footer class="workspace-footer"><span>IMU · Smart Business. Less Waste. Lower Emissions.</span><span class="badge tone-demo"><FlaskConical :size="12"/> Demo mode</span></footer></div>
  <UiDialog :open="mobile" title="Workspace navigation" description="Browse IMU workspaces" drawer @close="mobile=false"><SidebarMenu :slug="slug" mobile @navigate="mobile=false"/></UiDialog>
  <UiDialog :open="ask" title="Ask IMU" :description="'Using '+title+' context · '+demo.business.business.name" drawer @close="ask=false"><AdvisorChat :context="slug" compact :key="demo.active"/></UiDialog>
  <UiDialog :open="search" title="Global search" description="Jump to a workspace or find a product, transaction, report or recommendation." @close="search=false">
   <div class="command-box" @keydown.down.prevent="cursor=Math.max(0,Math.min(results.length-1,cursor+1))" @keydown.up.prevent="cursor=Math.max(0,cursor-1)">
    <label class="search-input"><Search :size="19"/><input v-model="query" aria-label="Search workspaces and records" placeholder="Type to search…" autofocus @keydown.enter.prevent="go(results[cursor]?.path)"></label>
    <div class="command-results"><button v-for="(result,index) in results" :key="result.id" type="button" :class="{highlighted:cursor===index}" @click="go(result.path)"><span>{{result.name}}<small>{{result.type}}</small></span><ArrowUpRight :size="15"/></button><p v-if="!results.length">No results.</p></div>
   </div>
  </UiDialog>
 </div>
</template>
