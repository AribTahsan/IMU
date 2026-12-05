'use client';
import { useMemo, useState } from 'react';
import { CalendarDays, ChartSpline, CloudSun, PackageCheck, Sparkles, Target } from 'lucide-react';
import { Badge, Button, Demo, LinkArrow, Overlay, PageHeader, Panel, Select, Stat } from '@/components/shared';
import { Waterfall, ForecastChart } from '@/components/charts';
import { accuracy, forecast, stock } from '@/lib/calculations';
import { dateLabel, day, number, pct, DEMO_DATE } from '@/lib/format';
import { useBusiness } from '@/lib/store';

export function Forecasting(){
 const data=useBusiness();
 const [product,setProduct]=useState(''),[horizon,setHorizon]=useState('7'),[granularity,setGranularity]=useState('Daily'),[detail,setDetail]=useState<string|null>(null);
 const points=useMemo(()=>forecast(data,product,Number(horizon),granularity),[data,product,horizon,granularity]);
 const tomorrow=useMemo(()=>forecast(data,product,1).at(-1)!,[data,product]);
 const evaluation=useMemo(()=>accuracy(points),[points]);
 const choice=data.products.find(p=>p.id===product);
 const detailProduct=data.products.find(p=>p.id===detail);
 const detailForecast=detailProduct?forecast(data,detailProduct.id,1).at(-1):undefined;
 const nextSignals=data.signals.filter(s=>s.date>=DEMO_DATE&&s.date<=day(Number(horizon)));
 const baseline=forecast({...data,signals:[]},product,1).at(-1)!.estimate;
 const contributions=data.signals.filter(s=>s.date===day(1)).map(s=>({label:s.category,value:Math.round(baseline*s.impact/100)}));
 const afterSignals=baseline+contributions.reduce((a,s)=>a+s.value,0);
 const steps=afterSignals===tomorrow.estimate?contributions:[...contributions,{label:'Model rounding',value:tomorrow.estimate-afterSignals}];
 const annotations=granularity==='Daily'?nextSignals.filter(s=>points.some(p=>p.date===s.date)).slice(0,3).map(s=>({label:dateLabel(s.date),text:s.category})):[];
 return <><PageHeader title="Demand Forecasting" subtitle="Plan production and stock with simulated forecasts informed by local context." kicker={<><ChartSpline size={13}/> DEMAND INTELLIGENCE</>}><Demo>Simulated model</Demo></PageHeader>
 <div className="grid three-cols"><Stat label="Tomorrow’s predicted demand" value={number(tomorrow.estimate)+' units'} icon={ChartSpline} note="Daily horizon · selected catalog"/><Stat label="Tomorrow’s prediction range" value={tomorrow.interval.join('–')+' units'} icon={Target} tone="purple" note="Illustrative range"/><Stat label="Signals in horizon" value={String(nextSignals.length)} icon={CloudSun} tone="blue" note="Weather, events and schedules"/></div>
 <div className="grid dashboard-feature"><Panel title="Demand outlook" subtitle={(choice?.name??'All products')+' · actual sales and simulated predictions'}><div className="filter-row"><Select label="Forecast product" value={product} onChange={setProduct} items={[{value:'',label:'All products'},...data.products.filter(p=>!p.archived).map(p=>({value:p.id,label:p.name}))]}/><Select label="Forecast granularity" value={granularity} onChange={setGranularity} items={['Hourly','Daily','Weekly','Monthly'].map(g=>({value:g,label:g}))}/><Select label="Forecast horizon" value={horizon} onChange={setHorizon} items={[3,7,14,30,60].map(n=>({value:String(n),label:n+(granularity==='Hourly'?' hours':' days')}))}/></div>
 <ForecastChart points={points} granularity={granularity} annotations={annotations}/><details className="spaced"><summary>View chart data</summary><div className="table-scroll"><table className="simple-table"><thead><tr><th>Period</th><th>Actual units</th><th>Prediction</th><th>Interval</th></tr></thead><tbody>{points.map(p=><tr key={p.label}><td>{p.label}</td><td>{p.actual??'—'}</td><td>{p.estimate}</td><td>{p.interval.join('–')}</td></tr>)}</tbody></table></div></details>
 </Panel><Panel title="What may shift demand" subtitle="Context signals and their demo assumptions"><div className="stack-list">{(nextSignals.length?nextSignals:data.signals).map(s=><div key={s.id} className="rank-row"><span className="tile tone-purple">{s.category==='Weather'?<CloudSun size={15}/>:<CalendarDays size={15}/>}</span><div><strong>{s.name}</strong><small>{dateLabel(s.date)} · {s.description}</small></div><Badge tone="purple">+{s.impact}%</Badge></div>)}</div><div className="spaced"><LinkArrow href="/dashboard/location">Inspect local signals</LinkArrow></div></Panel></div>
 <div className="grid two-cols"><Panel title="Tomorrow’s contextual adjustment" subtitle="Simulated model contributions in units"><Waterfall start={{label:'Baseline',value:baseline}} end={{label:'Predicted',value:tomorrow.estimate}} steps={steps}/><p className="muted">Context adjustments represent assumptions in the demo forecast. Historical sales establish the baseline.</p></Panel>
 <Panel title="Historical forecast evaluation" subtitle="Illustrative checks against synthetic actual sales"><div className="evidence">{[
 ['MAE',number(evaluation.mae,1),'Average absolute error in units'],['RMSE',number(evaluation.rmse,1),'Root mean square error emphasizes large misses'],['WAPE',pct(evaluation.wape),'Absolute error divided by actual volume'],['Bias',number(evaluation.bias,1)+' units','Average predicted units minus actual units'],['Interval coverage',pct(evaluation.coverage),'Share of observations inside the modeled interval']
 ].map(([name,val,description])=><div key={name} title={description}><small>{name}</small><b>{val}</b><small>{description}</small></div>)}</div><Badge tone="orange"><Sparkles size={13}/> Illustrative evaluation</Badge></Panel></div>
 <Panel title="Operational planning" subtitle="Review forecast volume against saleable on-hand stock"><div className="stack-list">{data.products.filter(p=>!p.archived&&(!product||p.id===product)).slice(0,6).map(p=>{const next=forecast(data,p.id,1).at(-1)!;const available=stock(data,p.id,true);return <div key={p.id} className="rank-row"><span className="tile tone-green"><PackageCheck size={16}/></span><div><strong>{p.name}</strong><small>{next.estimate} predicted · {available} saleable · {Math.max(0,next.estimate-available)} suggested extra units</small></div><Button size="small" variant="outline" onClick={()=>setDetail(p.id)}>Product forecast</Button></div>;})}</div></Panel>
 <Overlay drawer open={!!detailProduct} onOpenChange={o=>{if(!o)setDetail(null);}} title={detailProduct?.name??'Product forecast'} description="Product-level production guidance">{detailProduct&&detailForecast&&<div className="detail-body"><ForecastChart points={forecast(data,detailProduct.id,7)} height={225}/><div className="evidence"><div><small>Saleable stock</small><b>{stock(data,detailProduct.id,true)}</b></div><div><small>Tomorrow’s stock target</small><b>{detailForecast.estimate}</b></div><div><small>Illustrative safety stock</small><b>{detailForecast.interval[1]-detailForecast.estimate}</b></div></div><p>Review early-expiry batches before replenishing. Consider excess stock against the lower demand bound of {detailForecast.interval[0]} units.</p><LinkArrow href="/dashboard/purchases">Review purchasing</LinkArrow></div>}</Overlay>
 </>;
}
