<script setup lang="ts">
defineProps<{title:string;subtitle:string;kicker?:string}>();
</script>
<template><header class="page-heading"><div><div v-if="kicker||$slots.kicker" class="page-kicker"><span class="kicker-line"/><slot name="kicker">{{kicker}}</slot></div><h1>{{title}}</h1><p>{{subtitle}}</p></div><div v-if="$slots.default" class="page-actions"><slot/></div></header></template>
