'use client';
import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ArrowUpRight, Sparkles, Zap } from 'lucide-react';
import { toast } from 'sonner';
import { Badge, Button, Demo, Empty, Field, LinkArrow, Overlay, PageHeader, Panel, Select, Stat } from '@/components/shared';
import { dateLabel, money } from '@/lib/format';
import { uniqueOpportunity } from '@/lib/calculations';
import { statuses, type RecommendationStatus } from '@/lib/types';
import { useBusiness, useImu } from '@/lib/store';
export function RecommendationList({limit,compact=false}:{limit?:number;compact?:boolean}){
 const data=useBusiness(),update=useImu(s=>s.update);
 const search=useSearchParams();
 const [item,setItem]=useState<string|null>(()=>search.get('item'));
 const [status,setStatus]=useState('All'),[category,setCategory]=useState('All'),[order,setOrder]=useState('Priority');
 const list=data.recommendations.filter(r=>(status==='All'||r.status===status)&&(category==='All'||r.category===category)).sort((a,b)=>order==='Potential value'?b.impact-a.impact:order==='Newest'?b.date.localeCompare(a.date):['High','Medium','Low'].indexOf(a.priority)-['High','Medium','Low'].indexOf(b.priority)).slice(0,limit);
 const selected=data.recommendations.find(r=>r.id===item);
 function change(status:RecommendationStatus){
  if(!selected)return;
  update(d=>({...d,recommendations:d.recommendations.map(r=>r.id===selected.id?{...r,status}:r),activity:[{id:crypto.randomUUID(),label:selected.title+' · '+status,date:selected.date},...d.activity]}));
  toast.success('Recommendation '+status.toLowerCase());
 }
 const items=(choices:readonly string[])=>choices.map(s=>({label:s,value:s}));
 return <>{!compact&&<div className="filter-row"><Select label="Recommendation status" value={status} onChange={setStatus} items={items(['All',...statuses])}/><Select label="Recommendation category" value={category} onChange={setCategory} items={items(['All',...new Set(data.recommendations.map(r=>r.category))])}/><Select label="Sort recommendations" value={order} onChange={setOrder} items={items(['Priority','Potential value','Newest'])}/></div>}
 <div className="stack-list">{list.map(r=><button key={r.id} className="rank-row row-button" onClick={()=>setItem(r.id)}><span className={'tile tone-'+(r.priority==='High'?'orange':'purple')}><Zap size={16}/></span><div><strong>{r.title}</strong><small>{r.category} · {r.status}{!compact?' · '+dateLabel(r.date):''}</small></div><Badge tone={r.priority==='High'?'orange':'neutral'}>{r.priority}</Badge><b>{money(r.impact)}</b><ArrowUpRight size={15}/></button>)}{!list.length&&<Empty/>}</div>
 <Overlay drawer open={!!selected} title={selected?.title??'Recommendation'} description={selected?selected.category+' · '+selected.priority+' priority':'Simulated recommendation'} onOpenChange={open=>{if(!open)setItem(null);}}>
 {selected&&<div className="detail-body"><Demo>Estimated opportunity</Demo><p>{selected.reason}</p><div className="evidence"><div><small>Potential financial impact</small><b>{money(selected.impact)}</b></div><div><small>Simulated confidence</small><b>{selected.confidence}%</b></div>{selected.carbon&&<div><small>Estimated CO₂e avoided</small><b>{selected.carbon} kg</b></div>}</div><LinkArrow href={'/dashboard/'+selected.link}>Review supporting data</LinkArrow><Field label="Status"><Select label="Update status" value={selected.status} onChange={s=>change(s as RecommendationStatus)} items={items(statuses)}/></Field><div className="form-actions">{(['Accepted','Scheduled','Dismissed'] as const).map(s=><Button key={s} variant={s==='Accepted'?'primary':'outline'} onClick={()=>change(s)}>{s==='Scheduled'?'Postpone':s==='Dismissed'?'Dismiss':'Accept'}</Button>)}</div></div>}</Overlay></>;
}
export function Recommendations(){
 const data=useBusiness();
 return <><PageHeader title="Recommendations" subtitle="Review business opportunities and decide which actions to take."><Demo>Simulated recommendations</Demo></PageHeader><div className="grid three-cols"><Stat label="Estimated open opportunities" value={money(uniqueOpportunity(data))} icon={Zap} tip="Only the highest opportunity from each overlapping group is counted."/><Stat label="Awaiting review" value={String(data.recommendations.filter(r=>r.status==='New'||r.status==='Reviewing').length)} icon={Sparkles} tone="purple"/><Stat label="Accepted or scheduled" value={String(data.recommendations.filter(r=>r.status==='Accepted'||r.status==='Scheduled').length)} icon={ArrowUpRight}/></div><Panel title="Decision queue"><RecommendationList/></Panel></>;
}
