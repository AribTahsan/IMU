'use client';
import { useState, type FormEvent } from 'react';
import { Bot, Send, Sparkles, Plus, ArrowUpRight } from 'lucide-react';
import { Button, Demo, LinkArrow, PageHeader, Panel } from '@/components/shared';
import { id, mockAdvisor } from '@/lib/services';
import { useBusiness, useImu } from '@/lib/store';

const prompts:Record<string,string[]>={
 inventory:['Which inventory should I prioritize selling?','What product creates the most waste?'],
 forecasting:['How much should I produce tomorrow?','What should I stock for tomorrow?'],
 finance:['Which products have the lowest profit margin?','How can I reduce operating expenses?'],
 waste:['What product creates the most waste?','How can I improve sustainability?']
};
const general=['How much should I produce tomorrow?','What product creates the most waste?','Which products have the lowest profit margin?','What happens if I reduce production by 15%?'];
export function AdvisorChat({context='',compact=false}:{context?:string;compact?:boolean}) {
 const business=useBusiness();
 const active=useImu(s=>s.active);
 const from=useImu(s=>s.from),to=useImu(s=>s.to),update=useImu(s=>s.update);
 const [current,setCurrent]=useState<string>();
 const [text,setText]=useState('');
 const [waiting,setWaiting]=useState(false);
 const conversation=business.conversations.find(c=>c.id===current)??(current===undefined?business.conversations[0]:undefined);
 async function ask(question:string) {
   if(!question.trim()||waiting)return;
   const key=conversation?.id??id('CHAT');
   setCurrent(key);setWaiting(true);setText('');
   try {
     const response=await mockAdvisor.respond(question.trim(),business,{route:context,from,to});
     update(data=>({...data,conversations:data.conversations.some(c=>c.id===key)?data.conversations.map(c=>c.id===key?{...c,messages:[...c.messages,response]}:c):[{id:key,messages:[response]},...data.conversations]}),active);
   } finally {setWaiting(false);}
 }
 function submit(e:FormEvent){e.preventDefault();void ask(text);}
 return <div className={'advisor-chat '+(compact?'compact':'')}>
 <div className="advisor-controls"><Demo>Simulated advisor</Demo><Button size="small" variant="outline" disabled={waiting} onClick={()=>setCurrent('new')}><Plus size={14}/>New chat</Button></div>
 {!compact&&business.conversations.length>0&&<div className="chat-history" aria-label="Conversation history">{business.conversations.map((c,i)=><Button key={c.id} size="small" variant={c.id===conversation?.id?'outline':'ghost'} disabled={waiting} onClick={()=>setCurrent(c.id)}>{c.messages[0]?.question??'Conversation '+(i+1)}</Button>)}</div>}
 <div className="chat-feed" aria-live="polite">
 {!conversation?.messages.length&&!waiting&&<div className="chat-empty"><span className="tile tone-purple"><Bot size={24}/></span><h2>What would you like to know?</h2><p>Ask about your sales, demand, inventory or waste. Answers use {business.business.name}’s sample records and your selected date range.</p><div className="prompt-grid">{(prompts[context]??general).map(p=><button key={p} onClick={()=>void ask(p)}>{p}<ArrowUpRight size={15}/></button>)}</div></div>}
 {conversation?.messages.map(m=><div className="chat-exchange" key={m.id}><p className="chat-question">{m.question}</p><article className="chat-answer"><strong><Sparkles size={15}/> IMU Advisor</strong><p>{m.answer}</p>{m.evidence&&<div className="evidence">{m.evidence.map(e=><div key={e.label}><small>{e.label}</small><b>{e.value}</b></div>)}</div>}{m.link&&<LinkArrow href={'/dashboard/'+m.link}>Open supporting workspace</LinkArrow>}</article></div>)}
 {waiting&&<p className="chat-answer" role="status">Reviewing the demo records…</p>}
 </div><form className="chat-form" onSubmit={submit}><input aria-label="Ask IMU a question" placeholder="Ask about your business…" value={text} onChange={e=>setText(e.target.value)} maxLength={400}/><Button type="submit" size="icon" disabled={waiting||!text.trim()} aria-label="Send question"><Send size={17}/></Button></form><small className="chat-foot">Simulated analysis · {from} to {to} · Asia/Dhaka</small></div>;
}
export function AdvisorPage(){return <><PageHeader title="AI Business Advisor" subtitle="Turn your sample business records into questions you can act on."/><Panel><AdvisorChat/></Panel></>;}
