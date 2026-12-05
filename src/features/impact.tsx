'use client';
import { useState, type FormEvent } from 'react';
import { CalendarClock, Cloud, Droplets, Leaf, Plus, Trash2, Wallet, Zap } from 'lucide-react';
import { toast } from 'sonner';
import { Badge, Button, Demo, Empty, Field, LinkArrow, Overlay, PageHeader, Panel, Select, Stat } from '@/components/shared';
import { Chart, Donut } from '@/components/charts';
import { DataTable } from '@/components/data-table';
import { carbon, finance, previous, series, stock } from '@/lib/calculations';
import { dateLabel, day, DEMO_DATE, money, number, pct } from '@/lib/format';
import { factors } from '@/lib/seed';
import { id, recordWaste } from '@/lib/services';
import { useBusiness, useClient, useImu } from '@/lib/store';

export function Waste(){
 const data=useBusiness(),update=useImu(s=>s.update),from=useImu(s=>s.from),to=useImu(s=>s.to);
 const ready=useClient();
 const [open,setOpen]=useState(false),[chosen,setChosen]=useState(''),[discount,setDiscount]=useState(15),[review,setReview]=useState(false);
 const rows=data.waste.filter(w=>w.date>=from&&w.date<=to).slice().reverse().map(w=>({...w,name:data.products.find(p=>p.id===w.product)?.name??w.product}));
 const summary=finance(data,from,to);
 const grouped=Array.from(new Set(rows.map(r=>r.reason))).map(name=>({name,value:rows.filter(r=>r.reason===name).reduce((a,r)=>a+r.weight,0)}));
 const cohorts=Array.from(new Set(rows.map(r=>r.name))).map(name=>({name,value:rows.filter(r=>r.name===name).reduce((a,r)=>a+r.weight,0)})).sort((a,b)=>b.value-a.value);
 const near=data.batches.filter(b=>b.quantity>0&&b.expiry<=day(3)).sort((a,b)=>a.expiry.localeCompare(b.expiry));
 const eligible=data.products.filter(p=>!p.archived&&near.some(b=>b.product===p.id&&b.expiry>=DEMO_DATE));
 const candidate=eligible.find(p=>p.id===chosen)??eligible[0];
 const count=candidate?near.filter(b=>b.product===candidate.id&&b.expiry>=DEMO_DATE).reduce((sum,b)=>sum+b.quantity,0):0;
 const expected=Math.min(count,Math.round(count*(.28+discount/130)));
 const price=candidate?candidate.price*(1-discount/100):0;
 function log(e:FormEvent<HTMLFormElement>){
  e.preventDefault();const f=new FormData(e.currentTarget);
  try{update(d=>recordWaste(d,String(f.get('product')),Number(f.get('quantity')),String(f.get('reason'))));setOpen(false);toast.success('Waste recorded and inventory updated');}
  catch(err){toast.error((err as Error).message);}
 }
 return <><PageHeader title="Waste Management" subtitle="Track discarded food, understand the cost, and find ways to keep saleable stock moving."><Button disabled={!ready} onClick={()=>setOpen(true)}><Plus size={16}/> Log waste</Button></PageHeader>
 <div className="grid three-cols"><Stat label="Recorded food waste" value={number(summary.weight,2)+' kg'} icon={Trash2} tone="orange"/><Stat label="Cost of discarded stock" value={money(summary.loss)} icon={Wallet} tone="red"/><Stat label="Waste cost / sales revenue" value={pct(summary.revenue?summary.loss/summary.revenue*100:0)} icon={Leaf} tip="Cost of discarded inventory divided by revenue, before collected taxes."/></div>
 <div className="grid dashboard-feature"><Panel title="Recorded waste trend" subtitle="Weight and timing from the waste ledger"><Chart points={series(data,from,to)} lines={[{key:'weight',name:'Waste (kg)',type:'area',color:'var(--chart-orange)'}]}/></Panel><Panel title="Waste by reason"><Donut points={grouped} label="Recorded waste kilograms by reason"/></Panel></div>
 <div className="grid two-cols"><Panel title="Use-by timeline" subtitle="Check early batches before production or discounts"><div className="stack-list">{near.slice(0,7).map(b=><div key={b.id} className="rank-row"><span className="tile tone-orange"><CalendarClock size={15}/></span><div><strong>{data.products.find(p=>p.id===b.product)?.name}</strong><small>{b.quantity} units · {dateLabel(b.expiry)}</small></div><Badge tone={b.expiry<DEMO_DATE?'red':'orange'}>{b.expiry<DEMO_DATE?'Expired':'Check condition'}</Badge></div>)}</div><div className="spaced"><LinkArrow href="/dashboard/inventory">Open inventory</LinkArrow></div></Panel>
 <Panel title="Closing discount preview" subtitle="Use-by eligible batches only · review physical safety before any sale">{candidate?<div className="detail-body"><Select label="Discount product" value={candidate.id} onChange={setChosen} items={eligible.map(p=>({value:p.id,label:p.name}))}/><Field label={'Proposed discount · '+discount+'%'}><input type="range" min={0} max={50} value={discount} onChange={e=>{setDiscount(e.target.valueAsNumber);setReview(false);}}/></Field><div className="evidence"><div><small>Regular / proposed unit price</small><b>{money(candidate.price)} / {money(price)}</b></div><div><small>Expected sales / eligible units</small><b>{expected} / {count}</b></div><div><small>Potential recovery / gross margin</small><b>{money(expected*price)} / {money(expected*(price-candidate.cost))}</b></div><div><small>Potential waste avoided</small><b>{number(expected*candidate.weight,2)} kg</b></div></div><label><input type="checkbox" checked={review} onChange={e=>setReview(e.target.checked)}/> I reviewed the batch’s condition and proposed margin.</label><Button disabled={!review} onClick={()=>{update(d=>({...d,activity:[{id:id('ACT'),label:'Discount preview reviewed · '+candidate.name+' · '+discount+'%',date:DEMO_DATE},...d.activity]}));setReview(false);toast.success('Simulated discount review saved');}}>Save simulated discount review</Button></div>:<Empty>No eligible stock near its use-by date.</Empty>}</Panel></div>
 <div className="grid dashboard-feature"><Panel title="Waste log"><DataTable rows={rows} columns={[{accessorKey:'date',header:'Date'},{accessorKey:'name',header:'Product'},{accessorKey:'reason',header:'Reason'},{accessorKey:'quantity',header:'Units'},{accessorKey:'weight',header:'Weight (kg)',cell:({getValue})=>number(Number(getValue()),2)},{accessorKey:'loss',header:'Cost',cell:({getValue})=>money(Number(getValue()))}]}/></Panel><Panel title="Highest recorded waste by product">{cohorts.slice(0,7).map(p=><div key={p.name} className="rank-row"><div>{p.name}</div><b>{number(p.value,2)} kg</b></div>)}{!cohorts.length&&<Empty/>}</Panel></div>
 <Overlay open={open} onOpenChange={setOpen} title="Log food waste" description="This removes units from stock and records their cost and weight."><form className="detail-body" onSubmit={log}><Field label="Product"><select name="product" required><option value="">Choose product</option>{data.products.filter(p=>stock(data,p.id)>0).map(p=><option key={p.id} value={p.id}>{p.name} · {stock(data,p.id)} on hand</option>)}</select></Field><Field label="Units discarded"><input name="quantity" type="number" min="1" required/></Field><Field label="Reason"><select name="reason">{['Expired','Overstock','Damaged','Spoilage','Preparation waste','Unsold products','Other'].map(r=><option key={r}>{r}</option>)}</select></Field><Button type="submit">Record waste</Button></form></Overlay>
 </>;
}
export function Sustainability(){
 const data=useBusiness(),update=useImu(s=>s.update),from=useImu(s=>s.from),to=useImu(s=>s.to);
 const [open,setOpen]=useState(false),[resource,setResource]=useState('power');
 const rows=carbon(data,from,to),total=rows.reduce((sum,r)=>sum+r.amount,0);
 const s=finance(data,from,to);
 const prior=previous(from,to),baseline=finance(data,prior.from,prior.to);
 const saved=baseline.weight-s.weight;
 const intensity=s.revenue?total/(s.revenue/1000):0;
 const dimensions=[
  {label:'Waste cost efficiency',value:s.revenue?Math.max(0,100-s.loss/s.revenue*4000):0},
  {label:'Saleable inventory share',value:data.products.reduce((a,p)=>a+stock(data,p.id,true),0)/Math.max(1,data.batches.reduce((a,b)=>a+b.quantity,0))*100},
  {label:'Carbon intensity',value:s.revenue?Math.max(0,100-intensity*32):0}
 ];
 const score=dimensions.reduce((sum,d)=>sum+d.value,0)/dimensions.length;
 function addResource(e:FormEvent<HTMLFormElement>){e.preventDefault();const f=new FormData(e.currentTarget);update(d=>({...d,resources:[...d.resources,{id:id('RES'),date:String(f.get('date')),factor:resource,quantity:Number(f.get('quantity'))}]}));setOpen(false);toast.success('Resource activity recorded');}
 return <><PageHeader title="Carbon & Impact" subtitle="Understand how sample resource use and waste translate into estimated emissions." kicker={<><Leaf size={14}/> SUSTAINABILITY INTELLIGENCE</>}><Button onClick={()=>setOpen(true)}><Plus size={16}/> Record activity</Button></PageHeader>
 <div className="grid metrics-four"><Stat label="Estimated carbon footprint" value={number(total,1)+' kg CO₂e'} icon={Cloud}/><Stat label="Carbon intensity / ৳1,000 revenue" value={number(intensity,2)+' kg'} icon={Leaf}/><Stat label="Electricity activity" value={number(rows.find(r=>r.factor.id==='power')?.activity??0)+' kWh'} icon={Zap} tone="orange"/><Stat label="Water activity" value={number(rows.find(r=>r.factor.id==='water')?.activity??0)+' m³'} icon={Droplets} tone="blue"/></div>
 <div className="grid dashboard-feature"><Panel title="Emissions by activity" subtitle="Sample activity quantity multiplied by its demo factor" actions={<Demo>Estimated</Demo>}><Donut points={rows.map(r=>({name:r.label,value:r.amount}))} label="Estimated emissions contribution by activity" height={270}/></Panel>
 <Panel title="Illustrative sustainability score" subtitle="Equal-weight average of three demo indicators"><div className="score-number"><Leaf size={24}/><b>{number(score)}</b><small>/ 100</small></div>{dimensions.map(d=><div className="progress-row" key={d.label}><span>{d.label}</span><progress value={d.value} max="100" aria-label={d.label}/><b>{number(d.value)}</b></div>)}<p className="muted spaced">Waste efficiency is based on waste cost as a share of sales. Carbon intensity uses estimated CO₂e per ৳1,000 of sales. The score is an IMU demo estimate.</p></Panel></div>
 <Panel title="Activity and factor ledger" subtitle="Recorded activity in the synthetic dataset · illustrative, unverified emission factors"><DataTable rows={rows} search={false} columns={[{accessorKey:'label',header:'Activity'},{accessorKey:'activity',header:'Recorded sample quantity',cell:({row})=>number(row.original.activity,2)+' '+row.original.factor.unit},{id:'factor',header:'Demo factor',accessorFn:r=>r.factor.value,cell:({row})=>row.original.factor.value+' kg CO₂e / '+row.original.factor.unit},{id:'scope',header:'Scope',accessorFn:r=>r.factor.scope},{accessorKey:'amount',header:'Estimated kg CO₂e',cell:({getValue})=>number(Number(getValue()),2)}]}/><p className="muted spaced">Supplier-specific upstream data is missing. The demo factors are illustrative assumptions supplied with IMU.</p></Panel>
 <div className="grid two-cols"><Panel title="Waste cost and estimated emissions" subtitle={'Comparison against '+dateLabel(prior.from)+' – '+dateLabel(prior.to)}><div className="evidence"><div><small>Change in recorded waste weight</small><b>{number(-saved,1)} kg</b></div><div><small>Change in recorded waste cost</small><b>{money(s.loss-baseline.loss)}</b></div><div><small>Estimated change in waste emissions</small><b>{number(-saved*2.5,1)} kg CO₂e</b></div></div><p className="muted">The comparison uses the preceding period of the same length. Emissions apply the illustrative factor to the difference in recorded waste weight.</p></Panel><Panel title="Potential SDG alignment" subtitle="Illustrative areas of contribution"><div className="stack-list">{[['SDG 12','Responsible Consumption and Production','Record and prevent food waste.'],['SDG 13','Climate Action','Review activity-based emissions estimates.'],['SDG 8','Decent Work and Economic Growth','Track the cost of waste and improve resource efficiency.']].map(([goal,label,detail])=><div key={goal} className="rank-row"><Badge tone="green">{goal}</Badge><div><strong>{label}</strong><small>{detail}</small></div></div>)}</div></Panel></div>
 <Overlay open={open} onOpenChange={setOpen} title="Record resource activity" description="Add a synthetic activity record for this demo business."><form onSubmit={addResource} className="detail-body"><Field label="Resource"><Select label="Resource type" value={resource} onChange={setResource} items={factors.filter(f=>f.id!=='waste').map(f=>({value:f.id,label:f.label+' ('+f.unit+')'}))}/></Field><Field label="Quantity"><input name="quantity" type="number" min=".01" step=".01" required/></Field><Field label="Activity date"><input name="date" type="date" defaultValue={DEMO_DATE} required/></Field><Button type="submit">Record activity</Button></form></Overlay></>;
}
