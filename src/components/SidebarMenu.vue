<script setup lang="ts">
import { computed } from 'vue';
import { ChevronsUpDown, CircleHelp, PanelLeftClose, PanelLeftOpen, Store } from '@lucide/vue';
import { groups, route } from '@/lib/navigation';
import { useDemo } from '@/lib/demo';
import ImuBrand from './ImuBrand.vue';
const props=defineProps<{slug:string;mobile?:boolean}>();
const emit=defineEmits<{navigate:[]}>();
const demo=useDemo();
const collapsed=computed(()=>!props.mobile&&demo.collapsed);
const initials=computed(()=>demo.business.business.owner.split(' ').map(n=>n[0]).slice(0,2).join(''));
function toggle(){demo.collapsed=!demo.collapsed;demo.save();}
</script>
<template>
 <aside class="sidebar" :class="{collapsed}">
  <div class="sidebar-top"><ImuBrand :compact="collapsed"/><button v-if="!mobile" type="button" class="button button-icon button-ghost" :aria-label="collapsed?'Expand sidebar':'Collapse sidebar'" @click="toggle"><PanelLeftOpen v-if="collapsed" :size="17"/><PanelLeftClose v-else :size="17"/></button></div>
  <div class="sidebar-context"><span class="business-icon"><Store :size="16"/></span><div v-if="!collapsed"><strong>{{demo.business.business.name}}</strong><small>{{demo.preferences.language==='bn'?'ব্যবসার কর্মক্ষেত্র':'Business workspace'}}</small></div></div>
  <nav class="side-nav" aria-label="Workspace navigation"><div v-for="g in groups" :key="g.label" class="nav-group"><div v-if="!collapsed" class="nav-label">{{g.label}}</div><RouterLink v-for="node in g.nodes" :key="node.slug" :to="route(node.slug)" class="nav-link" :class="{selected:slug===node.slug}" :aria-current="slug===node.slug?'page':undefined" :aria-label="demo.preferences.language==='bn'?node.bn:node.name" :title="collapsed?(demo.preferences.language==='bn'?node.bn:node.name):undefined" @click="emit('navigate')"><component :is="node.icon" :size="17" :stroke-width="1.8"/><span v-if="!collapsed">{{demo.preferences.language==='bn'?node.bn:node.name}}</span><span v-if="!collapsed&&slug===node.slug" class="nav-dot"/></RouterLink></div></nav>
  <div class="side-bottom"><RouterLink to="/dashboard/settings" class="nav-link" aria-label="Help and settings" @click="emit('navigate')"><CircleHelp :size="17"/><template v-if="!collapsed">Help &amp; settings</template></RouterLink><RouterLink to="/dashboard/billing" class="sidebar-user" aria-label="View subscription" @click="emit('navigate')"><span class="avatar">{{initials}}</span><template v-if="!collapsed"><div><strong>{{demo.business.business.owner}}</strong><small>{{demo.business.plan}} · demo plan</small></div><ChevronsUpDown :size="14"/></template></RouterLink></div>
 </aside>
</template>
