<script setup lang="ts">
import { ArrowUpRight, Sparkles, Zap } from '@lucide/vue';
import { uniqueOpportunity } from '@/lib/calculations';
import { money } from '@/lib/format';
import { useDemo } from '@/lib/demo';
import PageHeader from '@/components/PageHeader.vue';
import MetricCard from '@/components/MetricCard.vue';
import UiPanel from '@/components/UiPanel.vue';
import AdvisorChat from '@/components/AdvisorChat.vue';
import RecommendationList from '@/components/RecommendationList.vue';
defineProps<{mode:'advisor'|'recommendations'}>();
const demo=useDemo();
</script>
<template><template v-if="mode==='advisor'"><PageHeader title="AI Business Advisor" subtitle="Turn your sample business records into questions you can act on."/><UiPanel><AdvisorChat/></UiPanel></template><template v-else><PageHeader title="Recommendations" subtitle="Review business opportunities and decide which actions to take."><span class="badge tone-demo">Simulated recommendations</span></PageHeader><div class="grid three-cols"><MetricCard label="Estimated open opportunities" :value="money(uniqueOpportunity(demo.business))" :icon="Zap"/><MetricCard label="Awaiting review" :value="String(demo.business.recommendations.filter(r=>r.status==='New'||r.status==='Reviewing').length)" :icon="Sparkles" tone="purple"/><MetricCard label="Accepted or scheduled" :value="String(demo.business.recommendations.filter(r=>r.status==='Accepted'||r.status==='Scheduled').length)" :icon="ArrowUpRight"/></div><UiPanel title="Decision queue"><RecommendationList/></UiPanel></template></template>
