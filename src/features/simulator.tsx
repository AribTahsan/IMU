'use client';
import { useState } from 'react';
import { ArrowRight, FlaskConical, Printer, RotateCcw, Save, SlidersHorizontal } from 'lucide-react';
import { toast } from 'sonner';
import { Badge, Button, Demo, Empty, Field, PageHeader, Panel, Select } from '@/components/shared';
import { Chart, ChartLegend, Waterfall } from '@/components/charts';
import { simulate } from '@/lib/calculations';
import { money, number } from '@/lib/format';
import { id } from '@/lib/services';
import { useBusiness, useImu } from '@/lib/store';
import type { Product, ScenarioInput } from '@/lib/types';
const fields:{key:keyof ScenarioInput;label:string;max:number;step:number;unit?:string}[]=[
 {key:'produced',label:'Production quantity',max:500,step:1,unit:'units'},{key:'purchased',label:'Purchasing quantity',max:250,step:1,unit:'units'},
 {key:'price',label:'Selling price',max:1500,step:1,unit:'৳'},{key:'cost',label:'Unit input cost',max:1000,step:1,unit:'৳'},
 {key:'discount',label:'Discount',max:100,step:1,unit:'%'},{key:'hours',label:'Operating hours',max:24,step:.5,unit:'hours'},
 {key:'demand',label:'Estimated demand',max:600,step:1,unit:'units'},{key:'energy',label:'Electricity consumption',max:100,step:.5,unit:'kWh'},
 {key:'wasteRate',label:'Unsold share discarded',max:100,step:1,unit:'%'}
];
function base(p:Product):ScenarioInput{return {produced:140,purchased:10,price:p.price,cost:p.cost,discount:0,hours:8,demand:123,energy:14,wasteRate:38};}
const format=(amount:number,currency:boolean,unit:string)=>currency?money(amount):number(amount,1)+(unit?' '+unit:'');
const metrics:{key:keyof ReturnType<typeof simulate>;label:string;currency?:boolean;unit?:string}[]=[
 {key:'revenue',label:'Expected revenue',currency:true},{key:'gross',label:'Expected gross profit',currency:true},{key:'contribution',label:'Scenario operating contribution',currency:true},
 {key:'operating',label:'Expected operating costs',currency:true},{key:'units',label:'Expected units sold',unit:'units'},{key:'unsold',label:'Expected unsold inventory',unit:'units'},
 {key:'waste',label:'Expected discarded weight',unit:'kg'},{key:'emissions',label:'Estimated carbon footprint',unit:'kg CO₂e'},{key:'capital',label:'Inventory capital required',currency:true}
];
export function SimulatorPreview(){
 const [units,setUnits]=useState(120);
 const model=simulate({produced:units,purchased:0,price:115,cost:47,discount:0,hours:8,demand:105,energy:14,wasteRate:38},.065);
 return <Panel title="Test a production decision" subtitle="Butter croissant · illustrative one-day scenario" className="sim-preview"><Field label={'Units prepared · '+units}><input type="range" value={units} min="60" max="190" onChange={e=>setUnits(e.target.valueAsNumber)}/></Field><div className="evidence"><div><small>Expected sales</small><b>{money(model.revenue)}</b></div><div><small>Unsold units</small><b>{model.unsold}</b></div><div><small>Estimated discards</small><b>{number(model.waste,1)} kg</b></div></div></Panel>;
}
export function Simulator(){
 const data=useBusiness();
 return <ScenarioWorkspace key={data.business.id}/>;
}
function ScenarioWorkspace(){
 const data=useBusiness(),update=useImu(s=>s.update);
 const products=data.products.filter(p=>!p.archived);
 const [productId,setProduct]=useState(products[0]?.id??'');
 const [override,setOverride]=useState<ScenarioInput>();
 const [name,setName]=useState('');
 const [compare,setCompare]=useState('');
 const p=products.find(p=>p.id===productId)??products[0];
 if(!p)return <><PageHeader title="What-If Simulator" subtitle="Compare decisions before you make them."/><Empty>Add an active product in Inventory to begin.</Empty></>;
 const baseline=base(p),input=override??baseline;
 const normal=simulate(baseline,p.weight),projected=simulate(input,p.weight);
 const best=simulate({...input,demand:Math.ceil(input.demand*1.15)},p.weight);
 const worst=simulate({...input,demand:Math.floor(input.demand*.85)},p.weight);
 const saved=data.scenarios.find(s=>s.id===compare);
 const savedOutput=saved?simulate(saved.input,data.products.find(p=>p.id===saved.product)?.weight??0):null;
 const lines=[{key:'baseline',name:'Baseline',type:'bar' as const,color:'var(--chart-blue)'},{key:'scenario',name:'Scenario',type:'bar' as const,color:'var(--chart-green)'}];
 const change=projected.contribution-normal.contribution;
 return <><PageHeader title="What-If Simulator" subtitle="Compare production, pricing, costs and waste before making a decision." kicker={<><FlaskConical size={13}/> SCENARIO LAB</>}><Button variant="outline" onClick={()=>window.print()}><Printer size={16}/> Print scenario</Button><Button onClick={()=>setOverride(undefined)}><RotateCcw size={16}/> Reset to baseline</Button></PageHeader>
 <div className="grid dashboard-feature"><Panel title="Scenario results" subtitle="Illustrative one-day model · amounts in BDT" actions={<Demo>Hypothetical</Demo>}>
 <div className="scenario-callout"><span className="tile tone-green"><ArrowRight size={19}/></span><div><strong>{money(Math.abs(change))} {change>=0?'higher':'lower'} operating contribution</strong><small>Compared with the default inputs for {p.name}.</small></div></div>
 <div className="table-scroll"><table className="simple-table"><thead><tr><th>Outcome</th><th>Baseline</th><th>Scenario</th>{savedOutput&&<th>{saved?.name}</th>}</tr></thead><tbody>{metrics.map(m=><tr key={m.key}><th>{m.label}</th><td>{format(normal[m.key],!!m.currency,m.unit??'')}</td><td><b>{format(projected[m.key],!!m.currency,m.unit??'')}</b></td>{savedOutput&&<td>{format(savedOutput[m.key],!!m.currency,m.unit??'')}</td>}</tr>)}</tbody></table></div>
 <div className="spaced"><ChartLegend lines={lines}/><Chart height={210} currency lines={lines} points={metrics.filter(m=>m.key==='revenue'||m.key==='gross'||m.key==='operating'||m.key==='contribution').map(m=>({label:m.key==='contribution'?'Contribution':m.label.replace('Expected ',''),baseline:normal[m.key],scenario:projected[m.key]}))}/></div>
 </Panel><Panel className="no-print" title="Scenario inputs" subtitle="Changes update results immediately" actions={<SlidersHorizontal size={17}/>}><Field label="Product"><Select label="Scenario product" value={p.id} onChange={v=>{setProduct(v);setOverride(undefined);}} items={products.map(x=>({value:x.id,label:x.name}))}/></Field>
 <div className="filter-row spaced"><Button size="small" variant="outline" onClick={()=>setOverride({...baseline,produced:119})}>Lean production</Button><Button size="small" variant="outline" onClick={()=>setOverride({...baseline,discount:15,demand:145})}>Closing discount</Button><Button size="small" variant="outline" onClick={()=>setOverride({...baseline,produced:170,demand:160})}>Busy weekend</Button></div>
 <div className="slider-stack">{fields.map(f=><label key={f.key} className="slider-field"><span>{f.label} <small>{f.unit}</small></span><input aria-label={f.label+' slider'} type="range" min={0} max={f.max} step={f.step} value={input[f.key]} onChange={e=>setOverride({...input,[f.key]:e.target.valueAsNumber})}/><input aria-label={f.label} type="number" min={0} max={f.max} step={f.step} value={input[f.key]} onChange={e=>setOverride({...input,[f.key]:Math.min(f.max,Math.max(0,e.target.valueAsNumber||0))})}/></label>)}</div></Panel></div>
 <div className="grid two-cols"><Panel title="Demand sensitivity" subtitle="Operating contribution if actual demand varies by 15%"><div className="evidence">{[['Lower demand',worst],['Current assumption',projected],['Higher demand',best]].map(([label,value])=><div key={String(label)}><small>{String(label)}</small><b>{money((value as typeof projected).contribution)}</b></div>)}</div><p className="muted">Unsold stock stays in inventory unless discarded. Contribution subtracts the cost of all units acquired, plus labor and electricity. Discard cost is already included in acquired inventory cost.</p></Panel>
 <Panel title="Saved scenarios" subtitle="Stored in this browser"><form className="form-actions" onSubmit={e=>{e.preventDefault();if(!name.trim())return;const key=id('SC');update(d=>({...d,scenarios:[...d.scenarios,{id:key,name:name.trim(),product:p.id,input}]}));setName('');setCompare(key);toast.success('Scenario saved');}}><input aria-label="Scenario name" required value={name} onChange={e=>setName(e.target.value)} maxLength={45} placeholder="Scenario name"/><Button type="submit"><Save size={15}/> Save scenario</Button></form><div className="spaced"><Select label="Compare saved scenario" value={compare} onChange={setCompare} items={[{value:'',label:'Choose saved scenario'},...data.scenarios.map(s=>({value:s.id,label:s.name}))]}/></div><div className="spaced"><Badge tone="orange">Demo emission factors · 0.59 kg CO₂e/kWh and 2.5 kg CO₂e/kg discarded</Badge></div></Panel></div>
 <Panel title="What changed operating contribution?" subtitle="Revenue, stock capital and operating cost effects relative to the baseline"><Waterfall currency start={{label:'Baseline',value:normal.contribution}} end={{label:'Scenario',value:projected.contribution}} steps={[{label:'Revenue',value:projected.revenue-normal.revenue},{label:'Stock capital',value:normal.capital-projected.capital},{label:'Operating costs',value:normal.operating-projected.operating}]}/></Panel>
 </>;
}
