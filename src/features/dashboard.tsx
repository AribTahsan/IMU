'use client';
import Link from 'next/link';
import { useMemo, useState, Suspense } from 'react';
import { ArrowDownRight, ArrowRight, ArrowUpRight, CalendarDays, CloudSun, FileText, Leaf, CircleDollarSign, MapPin, ShoppingBag, Sparkles, Trash2, TrendingUp, Wallet, Wheat, PackageSearch, Zap, ChevronRight, AlertTriangle } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { Badge, Button, Demo, Empty, LinkArrow, PageHeader, Panel, Stat } from '@/components/shared';
import { Chart, ChartLegend, Donut, Sparkline } from '@/components/charts';
import { carbonTotal, change, finance, forecast, performance, previous, series, stock, uniqueOpportunity } from '@/lib/calculations';
import { dateLabel, day, DEMO_DATE, money, number, pct } from '@/lib/format';
import { useBusiness, useImu } from '@/lib/store';
import { RecommendationList } from './recommendations';

const lines=[{key:'revenue',name:'Revenue',type:'area' as const},{key:'gross',name:'Gross profit',color:'var(--chart-blue)'},{key:'expenses',name:'Expenses',color:'var(--chart-orange)'},{key:'forecast',name:'Forecast',color:'var(--chart-purple)',dashed:true}];
export function PerformancePanel({preview=false}:{preview?:boolean}) {
 const data=useBusiness(),storedFrom=useImu(s=>s.from),storedTo=useImu(s=>s.to);
 const [period,setPeriod]=useState('Month');
 const from=period==='Month'?storedFrom:day(1-({Day:2,Week:7,Year:104}[period]??30),storedTo);
 const points=useMemo(()=>{
   if(period==='Day'){
     const days=data.transactions.filter(t=>t.date===storedTo);
     return Array.from({length:14},(_,i)=>{const hour=i+8;const chosen=days.filter(t=>t.hour===hour);const revenue=chosen.reduce((s,t)=>s+t.subtotal-t.discount,0);return {label:hour+':00',revenue,gross:revenue-chosen.flatMap(t=>t.items).reduce((s,t)=>s+t.cost*t.quantity,0),expenses:null,forecast:null};});
   }
   const history=series(data,from,storedTo,period==='Year'?12:period==='Week'?7:16);
   if(storedTo!==DEMO_DATE||history.length===0)return history;
   const latest=history.at(-1)!;
   const average=history.slice(-4).reduce((s,p)=>s+p.revenue,0)/Math.min(4,history.length);
   return [...history.slice(0,-1),{...latest,forecast:latest.revenue},{...latest,label:dateLabel(day(period==='Week'?1:2,storedTo)),revenue:null,gross:null,expenses:null,forecast:Math.round(average*1.055)},{...latest,label:dateLabel(day(period==='Week'?2:4,storedTo)),revenue:null,gross:null,expenses:null,forecast:Math.round(average*1.12)}];
 },[data,from,storedTo,period]);
 return <Panel className="performance-panel" title="Business performance" subtitle="Revenue, gross profit, and operating expenses" actions={<div className="segments" aria-label="Chart period">{['Day','Week','Month','Year'].map(item=><button key={item} aria-pressed={period===item} onClick={()=>setPeriod(item)}>{item}</button>)}</div>}><ChartLegend lines={lines}/><Chart points={points} lines={lines} shadedFrom={points.find(p=>p.forecast!==null)?.label} currency height={preview?205:254}/></Panel>;
}
export function IntelligenceBrief({preview=false}:{preview?:boolean}){
 const data=useBusiness(),lang=useImu(s=>s.preferences.language);
 const r=data.recommendations.find(r=>r.category==='Demand')??data.recommendations[0];
 const product=data.products.find(p=>p.id==='p1')??data.products[0];
 const demand=forecast(data,'p2',1).at(-1);
 const expiring=data.batches.filter(b=>b.product===product?.id&&b.expiry>=DEMO_DATE&&b.expiry<=day(2)).reduce((s,b)=>s+b.quantity,0);
 return <section className="intelligence" aria-label="Daily Intelligence Brief"><div className="orbit orbit-a"/><div className="orbit orbit-b"/><div className="orbit orbit-c"/>
 <div className="intelligence-content"><div className="intelligence-label"><span className="brief-icon"><Sparkles size={18}/></span><strong>{lang==='bn'?'দৈনিক ব্যবসায়িক সারসংক্ষেপ':'Daily Intelligence Brief'}</strong><span className="brief-badge"><i/> SIMULATED</span></div>
 <h2>{lang==='bn'?'আগামীর জন্য প্রস্তুত হোন।':'A stronger day is ahead.'}</h2>
 <p>Tomorrow’s demo forecast points to {number(demand?.estimate??0)} units of {data.products[1]?.name.toLowerCase()??'your second product'}.{expiring>0?' Review '+expiring+' units of '+product?.name.toLowerCase()+' nearing their use-by date.':''}</p>
 <div className="brief-factors"><span><TrendingUp size={15}/><b>{money(r?.impact??0,lang)}</b> potential upside</span><span><span className="confidence-dot"/><b>{r?.confidence??0}%</b> demo confidence</span></div>
 <Link href="/dashboard/recommendations" className="brief-link">{preview?'Explore recommendations':'Review recommended actions'}<ArrowRight size={15}/></Link></div></section>;
}
function Delta({value,inverse=false}:{value:number|null;inverse?:boolean}){
 if(value===null)return <span className="prev-copy">No prior-period activity</span>;
 const good=inverse?value<=0:value>=0;
 const Icon=value>=0?ArrowUpRight:ArrowDownRight;
 return <><span className={'delta '+(good?'positive':'negative')}><Icon size={13}/>{pct(Math.abs(value))}</span><span className="prev-copy">vs. prior period</span></>;
}
export function Dashboard(){
 const data=useBusiness(),from=useImu(s=>s.from),to=useImu(s=>s.to),lang=useImu(s=>s.preferences.language);
 const reduced=useReducedMotion();
 const summary=useMemo(()=>{const prior=previous(from,to);return {current:finance(data,from,to),prior:finance(data,prior.from,prior.to),emission:carbonTotal(data,from,to),previousEmission:carbonTotal(data,prior.from,prior.to),series:series(data,from,to,10),rank:performance(data,from,to)};},[data,from,to]);
 const top=summary.rank.slice(0,5),forecastPoint=forecast(data,'',1).at(-1)!;
 const expiry=data.batches.filter(b=>b.quantity>0&&b.expiry<=day(3)).sort((a,b)=>a.expiry.localeCompare(b.expiry));
 const wasteGroups=Object.entries(data.waste.filter(w=>w.date>=from&&w.date<=to).reduce<Record<string,number>>((a,w)=>({...a,[w.reason]:(a[w.reason]??0)+w.weight}),{})).map(([name,value])=>({name,value}));
 const metrics=[
 {key:'revenue' as const,label:lang==='bn'?'মোট আয়':'Total revenue',icon:CircleDollarSign,tone:'green',unit:'money',link:'finance',tip:'Sales revenue after discounts and before collected tax.'},
 {key:'gross' as const,label:lang==='bn'?'মোট মুনাফা':'Gross profit',icon:TrendingUp,tone:'blue',unit:'money',link:'finance',tip:'Revenue less the historical cost of items sold.'},
 {key:'expenses' as const,label:lang==='bn'?'পরিচালন ব্যয়':'Operating expenses',icon:Wallet,tone:'purple',unit:'money',link:'finance',tip:'Operating expenses recorded during this period.'},
 {key:'weight' as const,label:lang==='bn'?'খাদ্য বর্জ্য':'Food waste',icon:Trash2,tone:'orange',unit:'kg',link:'waste',tip:'Weight of discarded inventory from the sample waste ledger.'}];
 function ask(){window.dispatchEvent(new Event('imu:ask'));}
 return <motion.div initial={reduced?false:{opacity:0,y:5}} animate={{opacity:1,y:0}} transition={{duration:.22}} className="dashboard-content">
 <PageHeader title={lang==='bn'?'স্বাগতম, '+data.business.owner.split(' ')[0]:'Good afternoon, '+data.business.owner.split(' ')[0]} subtitle={lang==='bn'?'আজ আপনার ব্যবসার সারসংক্ষেপ দেখুন।':'Here’s what’s happening at '+data.business.name+' today.'} kicker={<><span className="kicker-line"/> BUSINESS COMMAND CENTER <span className="kicker-dot"/> {dateLabel(DEMO_DATE,lang)}</>}><Button variant="outline" asChild><Link href="/dashboard/reports"><FileText size={16}/> Generate report</Link></Button><Button onClick={ask}><Sparkles size={16}/> Ask IMU</Button></PageHeader>
 <div className="section-caption"><div><h2>{lang==='bn'?'ব্যবসার সারসংক্ষেপ':'Business overview'}</h2><span>{dateLabel(from,lang)} – {dateLabel(to,lang)}</span></div><Demo>{lang==='bn'?'ডেমো তথ্য':'Demo data'}</Demo></div>
 <div className="grid metrics-four">{metrics.map(m=><Stat key={m.key} label={m.label} value={m.unit==='money'?money(summary.current[m.key],lang):number(summary.current[m.key],1,lang)+' kg'} icon={m.icon} tone={m.tone} tip={m.tip} href={'/dashboard/'+m.link} note={<Delta value={change(summary.current[m.key],summary.prior[m.key])} inverse={m.key==='weight'||m.key==='expenses'}/> }><Sparkline tone={m.tone} values={summary.series.map(p=>p[m.key])}/></Stat>)}</div>
 <div className="grid dashboard-feature"><PerformancePanel/><div className="intelligence-stack"><IntelligenceBrief/><Panel className="tomorrow" title="Tomorrow’s demand" subtitle="Simulated whole-catalog forecast"><div className="tomorrow-row"><span className="tile tone-purple"><Wheat size={18}/></span><div><strong>{number(forecastPoint.estimate,0,lang)} units</strong><small>{forecastPoint.interval.join('–')} unit prediction range</small></div><Link href="/dashboard/forecasting" className="top-icon" aria-label="Explore demand forecast"><ChevronRight size={17}/></Link></div></Panel></div></div>
 <div className="grid three-cols"><Panel title="Top products" subtitle="Ranked by sales revenue" actions={<LinkArrow href="/dashboard/analytics">See analytics</LinkArrow>}><div className="stack-list">{top.map((p,i)=><div className="rank-row" key={p.id}><span className={'tile tone-'+['green','orange','purple','blue','green'][i]}><ShoppingBag size={15}/></span><div><strong>{p.name}</strong><small>{p.sold} sold · {p.category}</small></div><b>{money(p.revenue,lang)}</b></div>)}</div></Panel>
 <Panel title="Inventory watch" subtitle="Batches closest to their use-by date" actions={<LinkArrow href="/dashboard/inventory">Inventory</LinkArrow>}><div className="stack-list">{expiry.slice(0,5).map(b=><div key={b.id} className="rank-row"><span className="tile tone-orange"><PackageSearch size={15}/></span><div><strong>{data.products.find(p=>p.id===b.product)?.name}</strong><small>{b.quantity} units · {dateLabel(b.expiry,lang)}</small></div><Badge tone={b.expiry<DEMO_DATE?'red':'orange'}>{b.expiry<DEMO_DATE?'Expired':'Review'}</Badge></div>)}{!expiry.length&&<Empty>No batches near expiry.</Empty>}</div></Panel>
 <Panel title="Context signals" subtitle={data.business.area+' · simulated inputs'} actions={<LinkArrow href="/dashboard/location">Explore</LinkArrow>}><div className="stack-list">{data.signals.slice(0,4).map((s,i)=>{const Icon=[CloudSun,MapPin,CalendarDays,Zap][i];return <div key={s.id} className="rank-row"><span className="tile tone-blue"><Icon size={16}/></span><div><strong>{s.name}</strong><small>{s.category} · {dateLabel(s.date,lang)}</small></div></div>;})}</div></Panel></div>
 <div className="grid dashboard-feature"><Panel title="Action Center" subtitle="Prioritized decisions based on the shared demo records" actions={<LinkArrow href="/dashboard/recommendations">All recommendations</LinkArrow>}><Suspense fallback={<div className="skeleton"/>}><RecommendationList limit={3} compact/></Suspense></Panel><Panel title="Savings & sustainability" subtitle="Activity data and illustrative estimates"><div className="impact-mini"><div><span className="tile tone-green"><Leaf size={18}/></span><div><small>Estimated emissions</small><b>{number(summary.emission,1,lang)} kg CO₂e</b></div><Delta inverse value={change(summary.emission,summary.previousEmission)}/></div><div><span className="tile tone-orange"><AlertTriangle size={18}/></span><div><small>Recorded avoidable loss</small><b>{money(summary.current.loss,lang)}</b></div><Delta inverse value={change(summary.current.loss,summary.prior.loss)}/></div><div><span className="tile tone-purple"><Zap size={18}/></span><div><small>Estimated savings opportunities</small><b>{money(uniqueOpportunity(data),lang)}</b></div></div></div></Panel></div>
 <div className="grid two-cols"><Panel title="Waste by reason" subtitle="Recorded kilograms during this period"><Donut points={wasteGroups} label="Recorded food waste by reason"/></Panel><Panel title="Recent activity" subtitle="Updates to this demo business"><div className="stack-list">{data.activity.slice(0,6).map(a=><div className="rank-row" key={a.id}><span className="tile tone-green"><CalendarDays size={15}/></span><div><strong>{a.label}</strong><small>{dateLabel(a.date,lang)}</small></div></div>)}</div><p className="muted spaced">{number(data.products.filter(p=>stock(data,p.id)>0).length)} products with stock on hand</p></Panel></div>
 </motion.div>;
}
