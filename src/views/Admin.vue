<script setup lang="ts">
import { Activity, Boxes, ChartNoAxesCombined, ShieldCheck, UsersRound } from '@lucide/vue';
import ImuBrand from '@/components/ImuBrand.vue';
import PageHeader from '@/components/PageHeader.vue';
import MetricCard from '@/components/MetricCard.vue';
import UiPanel from '@/components/UiPanel.vue';
const records=[['Green Crust Bakery','Food and beverage','Professional','Demo profile reviewed'],['Shapla Grocers','Grocery','Business','Awaiting sample review'],['Dhaka Table','Restaurant','Professional','Demo profile reviewed'],['Lake Road Bites','Food cart','Basic','Awaiting sample review']];
</script>
<template><div class="public-shell"><header class="public-nav"><ImuBrand/><div class="form-actions"><span class="badge tone-demo">Administration preview</span><RouterLink class="button button-outline" to="/dashboard">Owner workspace</RouterLink></div></header><main class="main-content">
 <PageHeader title="Platform Administration" subtitle="A separate, synthetic overview for a future IMU platform operator."/>
 <div class="grid metrics-four"><MetricCard label="Sample businesses" value="4" :icon="UsersRound"/><MetricCard label="Demo profiles reviewed" value="2" :icon="ShieldCheck" tone="blue"/><MetricCard label="Simulated advisory requests" value="128" :icon="ChartNoAxesCombined" tone="purple"/><MetricCard label="Sample service checks" value="4 / 4" :icon="Activity"/></div>
 <UiPanel title="Registered demo businesses"><div class="table-scroll"><table class="simple-table"><thead><tr><th>Business</th><th>Category</th><th>Plan</th><th>Verification preview</th></tr></thead><tbody><tr v-for="record in records" :key="record[0]"><td v-for="(value,i) in record" :key="i"><span v-if="i===3" class="badge tone-neutral">{{value}}</span><template v-else>{{value}}</template></td></tr></tbody></table></div></UiPanel>
 <div class="grid three-cols"><UiPanel title="Subscription distribution"><template #actions><Boxes :size="17"/></template><div v-for="v in ['Basic · 1','Professional · 2','Business · 1']" :key="v" class="rank-row">{{v}}</div></UiPanel><UiPanel title="System health and activity"><div v-for="v in ['09:00 · Demo catalog rendered','09:05 · Synthetic cohort loaded','09:08 · Advisor sample accepted','09:12 · Local report preview ready']" :key="v" class="rank-row">{{v}}</div></UiPanel><UiPanel title="Audit and privacy"><p>Platform activity lists synthetic entries. Production identity, authorization, privacy controls and audit retention are future implementation work.</p><div class="spaced"><span class="badge tone-orange">Frontend-only preview</span></div></UiPanel></div>
</main></div></template>
