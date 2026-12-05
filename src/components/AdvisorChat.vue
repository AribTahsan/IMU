<script setup lang="ts">
import { computed, ref } from 'vue';
import { ArrowUpRight, Bot, FlaskConical, Plus, Send, Sparkles } from '@lucide/vue';
import { useDemo } from '@/lib/demo';
import { id, mockAdvisor } from '@/lib/services';
import { notify } from '@/lib/ui';
const props=withDefaults(defineProps<{context?:string;compact?:boolean}>(),{context:''});
const demo=useDemo(),current=ref<string>(),question=ref(''),pending=ref('');
const conversation=computed(()=>current.value===undefined?demo.business.conversations[0]:demo.business.conversations.find(c=>c.id===current.value));
const hints:Record<string,string[]>={inventory:['Which inventory should I prioritize selling?','What product creates the most waste?'],forecasting:['How much should I produce tomorrow?','What should I stock for tomorrow?'],finance:['Which products have the lowest profit margin?','How can I reduce operating expenses?'],waste:['What product creates the most waste?','How can I improve sustainability?']};
const prompts=computed(()=>hints[props.context]??['How much should I produce tomorrow?','What product creates the most waste?','Which products have the lowest profit margin?','What happens if I reduce production by 15%?']);
async function ask(text:string){
 const content=text.trim();if(!content||pending.value)return;
 const key=conversation.value?.id??id('CHAT'),active=demo.active;
 current.value=key;pending.value=content;question.value='';
 try{
  const answer=await mockAdvisor.respond(content,demo.business,{route:props.context,from:demo.from,to:demo.to});
  demo.update(d=>({...d,conversations:d.conversations.some(c=>c.id===key)?d.conversations.map(c=>c.id===key?{...c,messages:[...c.messages,answer]}:c):[{id:key,messages:[answer]},...d.conversations]}),active);
 }catch{notify('Unable to generate a simulated response.',true);}finally{pending.value='';}
}
</script>
<template><div class="advisor-chat" :class="{compact}"><div class="advisor-controls"><span class="badge tone-demo"><FlaskConical :size="12"/> Simulated advisor</span><button type="button" class="button button-small button-outline" :disabled="!!pending" @click="current='new'"><Plus :size="14"/> New chat</button></div>
 <div v-if="!compact&&demo.business.conversations.length" class="chat-history" aria-label="Conversation history"><button v-for="(c,i) in demo.business.conversations" :key="c.id" type="button" class="button button-small" :class="c.id===conversation?.id?'button-outline':'button-ghost'" :disabled="!!pending" @click="current=c.id">{{c.messages[0]?.question??'Conversation '+(i+1)}}</button></div>
 <div class="chat-feed" aria-live="polite"><div v-if="!conversation?.messages.length&&!pending" class="chat-empty"><span class="tile tone-purple"><Bot :size="24"/></span><h2>What would you like to know?</h2><p>Ask about your sales, demand, inventory or waste. Answers use {{demo.business.business.name}}’s sample records and your selected date range.</p><div class="prompt-grid"><button v-for="prompt in prompts" :key="prompt" type="button" @click="ask(prompt)">{{prompt}}<ArrowUpRight :size="15"/></button></div></div>
 <div v-for="answer in conversation?.messages" :key="answer.id" class="chat-exchange"><p class="chat-question">{{answer.question}}</p><article class="chat-answer"><strong><Sparkles :size="15"/> IMU Advisor</strong><p>{{answer.answer}}</p><div v-if="answer.evidence" class="evidence"><div v-for="item in answer.evidence" :key="item.label"><small>{{item.label}}</small><b>{{item.value}}</b></div></div><RouterLink v-if="answer.link" :to="'/dashboard/'+answer.link" class="text-link">Open supporting workspace <ArrowUpRight :size="14"/></RouterLink></article></div><p v-if="pending" class="chat-answer" role="status">Reviewing the demo records…</p></div>
 <form class="chat-form" @submit.prevent="ask(question)"><input v-model="question" aria-label="Ask IMU a question" placeholder="Ask about your business…" maxlength="400"><button type="submit" class="button button-icon button-primary" aria-label="Send question" :disabled="!!pending||!question.trim()"><Send :size="17"/></button></form><small class="chat-foot">Simulated analysis · {{demo.from}} to {{demo.to}} · Asia/Dhaka</small></div></template>
