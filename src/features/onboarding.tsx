'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, Check, Store } from 'lucide-react';
import { toast } from 'sonner';
import { Badge, Brand, Button, CsvPreview, Demo, Field, Panel } from '@/components/shared';
import { businesses } from '@/lib/seed';
import { useImu } from '@/lib/store';
const steps=['Business information','Business type','Business location','Operating hours','Products and categories','Existing sales and inventory','Business objectives','Dashboard personalization'];
const types=['Bakery','Grocery','Restaurant','Café','Food cart','Other retail business'];
const goals=['Improve profitability','Reduce food waste','Predict demand','Optimize inventory','Reduce energy costs','Track carbon footprint'];
type Profile={name:string;owner:string;type:string;area:string;open:string;close:string;category:string;products:string;source:string;goals:string[];focus:string};
export function Onboarding(){
 const [step,setStep]=useState(0),[summary,setSummary]=useState(false),[message,setMessage]=useState('');
 const [profile,setProfile]=useState<Profile>({name:'',owner:'',type:'Bakery',area:'',open:'08:00',close:'21:00',category:'',products:'',source:'Sample records',goals:[],focus:'Business performance'});
 const router=useRouter(),select=useImu(s=>s.select),update=useImu(s=>s.update),range=useImu(s=>s.setRange);
 function assign<K extends keyof Profile>(key:K,value:Profile[K]){setProfile(p=>({...p,[key]:value}));setMessage('');}
 function next(e:FormEvent<HTMLFormElement>){
  e.preventDefault();
  if(step===0&&(!profile.name.trim()||!profile.owner.trim())){setMessage('Enter a business and owner name.');return;}
  if(step===2&&!profile.area.trim()){setMessage('Enter an area or neighborhood.');return;}
  if(step===3&&profile.open>=profile.close){setMessage('Closing time must be after opening time.');return;}
  if(step===6&&!profile.goals.length){setMessage('Choose at least one business objective.');return;}
  if(step===7)setSummary(true);else setStep(step+1);
 }
 function finish(){
  const sample=businesses.find(b=>b.kind===profile.type)??businesses[0];select(sample.id);
  update(d=>({...d,business:{...d.business,name:profile.name.trim(),owner:profile.owner.trim(),kind:profile.type,area:profile.area.trim()},hours:profile.open+'–'+profile.close}),sample.id);
  try{localStorage.setItem('imu-onboarding-'+sample.id,JSON.stringify(profile));}catch{/* profile stays in memory */}
  range(profile.focus==='Inventory and waste'?14:30);toast.success('Demo workspace ready');router.push('/dashboard');
 }
 const completed=(index:number)=>index<step||summary;
 return <div className="onboarding"><header className="public-nav"><Brand/><Demo/><Button variant="outline" asChild><Link href="/dashboard">Open sample workspace</Link></Button></header><main className="onboarding-grid"><aside><span className="tile tone-green"><Store size={18}/></span><h2>Set up your workspace</h2><p className="muted">Personalize the sample business in eight steps.</p><ol className="onboarding-steps">{steps.map((label,index)=><li key={label} className={index===step&&!summary?'current':''}><span>{completed(index)?<Check size={14}/>:index+1}</span>{label}</li>)}</ol><Button variant="outline" onClick={()=>{setProfile({name:'Green Crust Bakery',owner:'Ayesha Rahman',type:'Bakery',area:'Dhanmondi, Dhaka',open:'08:00',close:'21:00',category:'Bread and pastries',products:'White bread, Butter croissant',source:'Sample records',goals:['Predict demand','Reduce food waste'],focus:'Business performance'});setMessage('');}}>Load sample profile</Button></aside>
 <Panel className="onboarding-panel" title={summary?'Review your demo workspace':steps[step]} subtitle={summary?'Confirm the profile before opening the Command Center.':'Step '+(step+1)+' of '+steps.length}>
 <progress className="onboarding-progress" max={8} value={summary?8:step+1} aria-label="Onboarding progress"/>
 {summary?<div className="detail-body"><h3>{profile.name}</h3><p>{profile.owner} · {profile.type} · {profile.area}</p><p>{profile.open}–{profile.close} · {profile.source}</p><p>{profile.category||'Sample product categories'} · {profile.focus}</p><div className="form-actions">{profile.goals.map(g=><Badge key={g} tone="green">{g}</Badge>)}</div><p className="muted">Product and source choices are saved as onboarding preferences. You can add stock and products in Inventory.</p><div className="form-actions"><Button variant="outline" onClick={()=>setSummary(false)}>Back</Button><Button onClick={finish}>Open demo dashboard<ArrowRight size={16}/></Button></div></div>:<form className="detail-body" onSubmit={next}>
 {step===0&&<><Field label="Business name"><input value={profile.name} onChange={e=>assign('name',e.target.value)} required maxLength={60}/></Field><Field label="Owner name"><input value={profile.owner} onChange={e=>assign('owner',e.target.value)} required maxLength={50}/></Field></>}
 {step===1&&<div className="choice-grid">{types.map(t=><label key={t}><input type="radio" checked={profile.type===t} onChange={()=>assign('type',t)}/>{t}</label>)}</div>}
 {step===2&&<Field label="Area or neighborhood"><input value={profile.area} onChange={e=>assign('area',e.target.value)} placeholder="Dhanmondi, Dhaka" required maxLength={65}/></Field>}
 {step===3&&<div className="form-grid"><Field label="Opening time"><input type="time" value={profile.open} required onChange={e=>assign('open',e.target.value)}/></Field><Field label="Closing time"><input type="time" value={profile.close} required onChange={e=>assign('close',e.target.value)}/></Field></div>}
 {step===4&&<><Field label="Primary product category"><input value={profile.category} onChange={e=>assign('category',e.target.value)} placeholder="Bread and pastries"/></Field><Field label="Product names"><textarea value={profile.products} onChange={e=>assign('products',e.target.value)} placeholder="White bread, Butter croissant"/></Field></>}
 {step===5&&<><div className="choice-grid">{['Sample records','Manual entry','CSV preview'].map(s=><label key={s}><input checked={profile.source===s} onChange={()=>assign('source',s)} type="radio"/>{s}</label>)}</div>{profile.source==='CSV preview'&&<div><CsvPreview/><pre className="csv-preview" hidden/></div>}{profile.source==='Manual entry'&&<p className="muted">Add your demo records through Inventory and Sales & POS after setup.</p>}</>}
 {step===6&&<div className="choice-grid">{goals.map(g=><label key={g}><input type="checkbox" checked={profile.goals.includes(g)} onChange={e=>assign('goals',e.target.checked?[...profile.goals,g]:profile.goals.filter(v=>v!==g))}/>{g}</label>)}</div>}
 {step===7&&<Field label="Workspace focus"><select value={profile.focus} onChange={e=>assign('focus',e.target.value)}><option>Business performance</option><option>Inventory and waste</option><option>Demand planning</option></select></Field>}
 {message&&<p className="negative" role="alert">{message}</p>}<div className="form-actions"><Button type="button" variant="outline" disabled={step===0} onClick={()=>{setStep(step-1);setMessage('');}}><ArrowLeft size={15}/> Back</Button><Button type="submit">{step===7?'Review setup':'Continue'}<ArrowRight size={15}/></Button></div>
 </form>}</Panel></main></div>;
}
