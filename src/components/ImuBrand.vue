<script setup lang="ts">
defineProps<{compact?:boolean}>();
</script>
<template><RouterLink to="/" class="brand" aria-label="IMU home"><img src="/imu.svg" width="34" height="34" alt=""><b v-if="!compact">imu<span>.</span></b></RouterLink></template>
