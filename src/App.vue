<script setup lang="ts">
import { watch } from 'vue';
import { useDemo } from '@/lib/demo';
import { message } from '@/lib/ui';
const demo=useDemo();
watch(()=>demo.preferences.language,language=>{document.documentElement.lang=language;},{immediate:true});
</script>
<template>
 <RouterView v-slot="{Component}"><component :is="Component" :key="$route.path.startsWith('/dashboard')?'dashboard':$route.path"/></RouterView>
 <Transition><aside v-if="message" class="vue-toast" :class="{'toast-error':message.error}" :role="message.error?'alert':'status'">{{message.text}}</aside></Transition>
</template>
