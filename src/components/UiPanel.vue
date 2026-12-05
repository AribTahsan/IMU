<script setup lang="ts">
defineProps<{title?:string;subtitle?:string}>();
</script>
<template><section class="panel"><div v-if="title||$slots.actions" class="panel-head"><div><h2 v-if="title">{{title}}</h2><p v-if="subtitle">{{subtitle}}</p></div><slot name="actions"/></div><slot/></section></template>
