<script setup lang="ts">
import { ref } from 'vue';
defineProps<{label?:string}>();
const preview=ref('');
async function read(event:Event){
 const file=(event.target as HTMLInputElement).files?.[0];
 preview.value=file?(await file.slice(0,15000).text()).split(/\r?\n/).filter(Boolean).slice(0,6).join('\n'):'';
}
</script>
<template><div><label class="button button-outline csv-button">{{label??'Preview CSV'}}<input type="file" :aria-label="label??'Preview CSV'" accept=".csv,text/csv" @change="read"></label><pre v-if="preview" class="csv-preview">{{preview}}</pre></div></template>
