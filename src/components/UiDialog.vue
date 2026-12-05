<script setup lang="ts">
import { nextTick, useId, useTemplateRef, watch } from 'vue';
import { X } from '@lucide/vue';
const props=defineProps<{open:boolean;title:string;description?:string;drawer?:boolean}>();
const emit=defineEmits<{close:[]}>();
const dialog=useTemplateRef<HTMLDialogElement>('dialog');
const titleId=useId(),descId=useId();
watch(()=>props.open,async open=>{
 await nextTick();
 if(open&&!dialog.value?.open)dialog.value?.showModal();
 if(!open&&dialog.value?.open)dialog.value.close();
},{immediate:true});
</script>
<template>
 <Teleport to="body">
  <dialog ref="dialog" class="vue-dialog" :class="{drawer}" :aria-labelledby="titleId" :aria-describedby="description?descId:undefined" @cancel.prevent="emit('close')" @close="open&&emit('close')" @click.self="emit('close')">
   <section class="vue-dialog-inner">
    <header class="dialog-head"><h2 :id="titleId">{{title}}</h2><button type="button" class="button button-icon button-ghost" aria-label="Close" @click="emit('close')"><X :size="19"/></button></header>
    <p v-if="description" :id="descId" class="dialog-description">{{description}}</p>
    <slot v-if="open"/>
   </section>
  </dialog>
 </Teleport>
</template>
