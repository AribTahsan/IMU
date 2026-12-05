'use client';
import { useMemo, useState } from 'react';
import { ChartNoAxesCombined, Clock, ShoppingCart, Target, TrendingUp } from 'lucide-react';
import { Badge, Button, Empty, Overlay, PageHeader, Panel, Select, Stat } from '@/components/shared';
import { Chart, ChartLegend, Donut, ScatterPlot } from '@/components/charts';
import { DataTable } from '@/components/data-table';
import { change, finance, inRange, performance, previous, series } from '@/lib/calculations';
import { dateLabel, money, number, pct } from '@/lib/format';
import { useBusiness, useImu } from '@/lib/store';
const days=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const hours=Array.from({length:14},(_,i)=>i+8);
const weekday=(date:string)=>new Date(date+'T12:00:00Z').getUTCDay();
export function Analytics(){
 const data=useBusiness(),from=useImu(s=>s.from),to=useImu(s=>s.to);
 const [category,setCategory]=useState(''),[product,setProduct]=useState(''),[cell,setCell]=useState<{day:number;hour:number}|null>(null);
 const products=data.products.filter(p=>!category||p.category===category);
 const filtered=useMemo(()=>{
   if(!category&&!product)return data;
   const keys=new Set(data.products.filter(p=>(!category||p.category===category)&&(!product||p.id===product)).map(p=>p.id));
   const transactions=data.transactions.flatMap(t=>{
     const items=t.items.filter(i=>keys.has(i.product));
     if(!items.length)return [];
     const subtotal=items.reduce((sum,i)=>sum+i.quantity*i.price,0);
     const discount=t.subtotal?t.discount/t.subtotal*subtotal:0;
     return [{...t,items,subtotal,discount,total:subtotal-discount}];
   });
   return {...data,transactions};
 },[data,category,product]);
 const transactions=filtered.transactions.filter(t=>inRange(t.date,from,to));
 const s=finance(filtered,from,to),prior=previous(from,to),p=finance(filtered,prior.from,prior.to);
 const trend=change(s.revenue,p.revenue);
 const best=performance(filtered,from,to).filter(p=>p.sold>0);
 const grid=Array.from({length:7},()=>Array(14).fill(0) as number[]);
 for(const t of transactions){if(t.hour>=8&&t.hour<=21)grid[weekday(t.date)][t.hour-8]++;}
 const max=Math.max(1,...grid.flat());
 const popular=best.slice(0,5);
 const baskets=transactions.map(t=>new Set(t.items.map(i=>i.product)));
 const occurrences=new Map(popular.map(p=>[p.id,baskets.filter(b=>b.has(p.id)).length]));
 const categoryRows=Array.from(new Set(best.map(p=>p.category))).map(name=>({name,value:best.filter(p=>p.category===name).reduce((a,p)=>a+p.revenue,0)}));
 const chartLines=[{key:'revenue',name:'Revenue',type:'area' as const},{key:'gross',name:'Gross profit',color:'var(--chart-blue)'}];
 return <><PageHeader title="Business Analytics" subtitle="Explore trends across products, baskets and trading hours." kicker={<><ChartNoAxesCombined size={14}/> PERFORMANCE INTELLIGENCE</>}><Select label="Analytics category" value={category} onChange={v=>{setCategory(v);setProduct('');}} items={[{value:'',label:'All categories'},...Array.from(new Set(data.products.map(p=>p.category))).map(c=>({value:c,label:c}))]}/><Select label="Analytics product" value={product} onChange={setProduct} items={[{value:'',label:'All products'},...products.map(p=>({value:p.id,label:p.name}))]}/></PageHeader>
 <div className="grid metrics-four"><Stat label="Revenue" value={money(s.revenue)} icon={TrendingUp} note={trend===null?'No prior-period sales':pct(trend)+' vs. previous period'}/><Stat label="Gross profit" value={money(s.gross)} icon={Target} tone="blue"/><Stat label="Average order value" value={money(s.average)} icon={ShoppingCart} tone="purple"/><Stat label="Transactions" value={number(s.orders)} icon={Clock} tone="orange"/></div>
 <div className="grid dashboard-feature"><Panel title="Revenue and gross profit" subtitle="Selected date window"><ChartLegend lines={chartLines}/><Chart points={series(filtered,from,to)} lines={chartLines} currency/></Panel><Panel title="Revenue mix" subtitle="Contribution by product category"><Donut points={categoryRows} label="Revenue mix by product category"/></Panel></div>
 <Panel title="Trading-hour heatmap" subtitle="Select a cell to inspect transactions at that weekday and Dhaka hour"><div className="table-scroll"><table className="heatmap"><thead><tr><th>Day</th>{hours.map(h=><th key={h}>{h}:00</th>)}</tr></thead><tbody>{grid.map((row,d)=><tr key={days[d]}><th>{days[d]}</th>{row.map((value,i)=><td key={i}><button aria-label={days[d]+' '+hours[i]+':00 · '+value+' transactions'} style={{background:'color-mix(in srgb,var(--accent) '+Math.round(value/max*64)+'%,var(--surface-sub))',color:value/max>.75?'var(--heat-contrast)':'var(--text)'}} onClick={()=>setCell({day:d,hour:hours[i]})}>{value||'·'}</button></td>)}</tr>)}</tbody></table></div></Panel>
 <div className="grid two-cols"><Panel title="Product performance" subtitle="Select a sortable column to compare top and low performers"><DataTable pageSize={6} rows={best} columns={[{accessorKey:'name',header:'Product'},{accessorKey:'sold',header:'Units'},{accessorKey:'revenue',header:'Revenue',cell:({getValue})=>money(Number(getValue()))},{accessorKey:'profit',header:'Gross profit',cell:({getValue})=>money(Number(getValue()))}]}/></Panel>
 <Panel title="Revenue versus margin" subtitle="Bubble size represents units sold"><ScatterPlot data={best.map(p=>({name:p.name,revenue:p.revenue,margin:p.revenue?p.profit/p.revenue*100:0,units:p.sold}))}/></Panel></div>
 <div className="grid two-cols"><Panel title="Product purchase correlations" subtitle="Phi correlation across baskets for top-selling products"><div className="table-scroll"><table className="heatmap"><thead><tr><th>Product</th>{popular.map(p=><th key={p.id} title={p.name}>{p.sku}</th>)}</tr></thead><tbody>{popular.map(a=><tr key={a.id}><th>{a.name}</th>{popular.map(b=>{const left=occurrences.get(a.id)??0,right=occurrences.get(b.id)??0,both=baskets.filter(s=>s.has(a.id)&&s.has(b.id)).length,n=baskets.length,den=Math.sqrt(left*right*(n-left)*(n-right));return <td key={b.id}><Badge tone={a.id===b.id?'green':'blue'}>{den?number((n*both-left*right)/den,2):'—'}</Badge></td>;})}</tr>)}</tbody></table></div><p className="muted spaced">Positive values indicate products appeared together more often than expected from their individual frequencies.</p>{!popular.length&&<Empty/>}</Panel><Panel title="Day-of-week mix"><Chart points={grid.map((row,i)=>({label:days[i],morning:row.slice(0,5).reduce((a,b)=>a+b,0),later:row.slice(5).reduce((a,b)=>a+b,0)}))} lines={[{key:'morning',name:'Morning',type:'bar',stack:'orders'},{key:'later',name:'Afternoon and evening',type:'bar',stack:'orders'}]}/></Panel></div>
 <Overlay open={!!cell} drawer title={cell?days[cell.day]+' · '+cell.hour+':00':'Trading hour'} description="Transactions in the selected date window" onOpenChange={o=>{if(!o)setCell(null);}}>{cell&&<DataTable rows={transactions.filter(t=>weekday(t.date)===cell.day&&t.hour===cell.hour)} columns={[{accessorKey:'id',header:'Transaction'},{accessorKey:'date',header:'Date',cell:({getValue})=>dateLabel(String(getValue()))},{accessorKey:'method',header:'Payment'},{accessorKey:'total',header:'Paid',cell:({getValue})=>money(Number(getValue()))}]}/>}<Button className="spaced" variant="outline" onClick={()=>setCell(null)}>Back to analytics</Button></Overlay></>;
}
