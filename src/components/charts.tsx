'use client';
import { useId } from 'react';
import { Area, Bar, CartesianGrid, ComposedChart, Legend, Line, Pie, PieChart, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis, Cell, Scatter, ScatterChart, ZAxis, type TooltipContentProps } from 'recharts';
import { money, number, shortMoney } from '@/lib/format';
import { useClient } from '@/lib/store';
import type { Forecast } from '@/lib/types';
import { Empty } from '@/components/shared';
const colors=['var(--chart-green)','var(--chart-purple)','var(--chart-blue)','var(--chart-orange)','var(--chart-mint)','var(--chart-red)'];
function ChartTooltip({active,payload,label,currency=false}:Partial<TooltipContentProps>&{currency?:boolean}) {
 if(!active||!payload?.length)return null;
 return <div className="chart-tooltip"><strong>{label}</strong>{payload.filter(s=>s.value!=null&&s.value!=='').map((s,i)=><div key={i}><i style={{background:s.color}}/>{s.name}<b>{Array.isArray(s.value)?s.value.join('–'):typeof s.value==='number'?(currency?money(s.value):number(s.value,1)):s.value}</b></div>)}</div>;
}
type Point={label:string;[key:string]:string|number|null|[number,number]};
type Series={key:string;name:string;color?:string;type?:'bar'|'area'|'line';dashed?:boolean;stack?:string};
export function Chart({points,lines,height=256,currency=false,reference,shadedFrom,annotations=[],summary}:{points:Point[];lines:Series[];height?:number;currency?:boolean;reference?:string;shadedFrom?:string;annotations?:{label:string;text:string}[];summary?:string}) {
 const uid=useId().replaceAll(':','');
 const ready=useClient();
 if(!points.length)return <Empty>No data to chart in this period.</Empty>;
 return <div className="chart" style={{height}} role="img" aria-label={summary??lines.map(l=>l.name).join(', ')+' by period'}>
 {ready&&<ResponsiveContainer width="100%" height="100%" minWidth={0}><ComposedChart data={points} margin={{top:9,right:12,bottom:0,left:0}}>
 <defs>{lines.map(({key,color},i)=><linearGradient key={key} id={uid+key} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={color??colors[i%colors.length]} stopOpacity={key==='interval'?.21:.22}/><stop offset="100%" stopColor={color??colors[i%colors.length]} stopOpacity={key==='interval'?.17:.015}/></linearGradient>)}</defs>
 <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="4 4"/>
 <XAxis dataKey="label" tickLine={false} axisLine={false} minTickGap={22} tickMargin={12} tick={{fill:'var(--muted)',fontSize:11}}/>
 <YAxis tickLine={false} axisLine={false} tickMargin={9} width={currency?54:44} tick={{fill:'var(--muted)',fontSize:11}} tickFormatter={currency?shortMoney:(value:number)=>number(value)}/>
 <Tooltip cursor={{stroke:'var(--muted)',strokeDasharray:'3 4'}} content={(props)=><ChartTooltip {...props} currency={currency}/>}/>
 {shadedFrom&&<ReferenceArea x1={shadedFrom} x2={points.at(-1)?.label} fill="var(--chart-purple)" fillOpacity={.07} stroke="none"/>}
 {reference&&<ReferenceLine x={reference} stroke="var(--chart-purple)" strokeDasharray="4 4" label={{value:'Current',position:'insideTopRight',fill:'var(--chart-purple)',fontSize:11}}/>}
 {annotations.map(a=><ReferenceLine key={a.label} x={a.label} stroke="var(--chart-orange)" strokeOpacity={.5} strokeDasharray="2 5" label={{value:a.text,position:'insideBottomRight',fill:'var(--orange-text)',fontSize:10}}/>)}
 {lines.map(({key,name,color,type,dashed,stack},i)=>{
  const c=color??colors[i%colors.length];
  return type==='bar'?<Bar key={key} name={name} dataKey={key} stackId={stack} fill={c} maxBarSize={27} radius={[3,3,0,0]} isAnimationActive={false}/>:type==='area'?<Area key={key} name={name} dataKey={key} type="monotone" stroke={key==='interval'?'none':c} fill={'url(#'+uid+key+')'} strokeWidth={2.3} isAnimationActive={false}/>:<Line key={key} name={name} dataKey={key} type="monotone" stroke={c} strokeWidth={2.25} dot={false} activeDot={{r:4}} strokeDasharray={dashed?'5 5':undefined} isAnimationActive={false}/>;
 })}
 </ComposedChart></ResponsiveContainer>}</div>;
}
export function ChartLegend({lines}:{lines:Series[]}) {return <div className="legend">{lines.map((line,i)=><span key={line.key}><i className={line.dashed?'dashed':''} style={{color:line.color??colors[i%colors.length]}}/>{line.name}</span>)}</div>;}
export function Donut({points,label,height=220}:{points:{name:string;value:number}[];label:string;height?:number}) {
 const ready=useClient();
 if(!points.some(p=>p.value>0))return <Empty>No recorded activity in this period.</Empty>;
 return <div className="chart" style={{height}} role="img" aria-label={label}>{ready&&<ResponsiveContainer width="100%" height="100%" minWidth={0}><PieChart><Pie data={points} dataKey="value" nameKey="name" innerRadius="55%" outerRadius="82%" paddingAngle={3} isAnimationActive={false}>{points.map((p,i)=><Cell key={p.name} fill={colors[i%colors.length]} stroke="none"/>)}</Pie><Tooltip content={props=><ChartTooltip {...props}/>}/><Legend iconSize={7} iconType="circle" wrapperStyle={{fontSize:'11px'}}/></PieChart></ResponsiveContainer>}</div>;
}
export function ScatterPlot({data}:{data:{name:string;revenue:number;margin:number;units:number}[]}) {
 const ready=useClient();
 return <div className="chart" style={{height:235}} role="img" aria-label="Product revenue versus gross margin">{ready&&<ResponsiveContainer width="100%" height="100%" minWidth={0}><ScatterChart><CartesianGrid stroke="var(--line)" strokeDasharray="4 4"/><XAxis dataKey="revenue" name="Revenue" type="number" tickFormatter={shortMoney} tick={{fill:'var(--muted)',fontSize:11}}/><YAxis dataKey="margin" name="Gross margin" unit="%" type="number" tick={{fill:'var(--muted)',fontSize:11}}/><ZAxis dataKey="units" range={[25,145]}/><Tooltip content={p=><ChartTooltip {...p}/>}/><Scatter data={data} fill="var(--chart-purple)" isAnimationActive={false}/></ScatterChart></ResponsiveContainer>}</div>;
}
export function ForecastChart({points,height=302,granularity='Daily',annotations=[]}:{points:Forecast[];height?:number;granularity?:string;annotations?:{label:string;text:string}[]}) {
 const lines:Series[]=[{key:'interval',name:'Prediction range',type:'area',color:'var(--chart-purple)'},{key:'actual',name:'Actual demand',color:'var(--chart-green)'},{key:'prior',name:'Historical prediction',color:'var(--chart-blue)',dashed:true},{key:'future',name:'Future prediction',color:'var(--chart-purple)',dashed:true}];
 return <><ChartLegend lines={lines}/><Chart points={points.map(p=>({label:p.label,actual:p.actual,prior:p.actual!==null?p.estimate:null,future:p.future,interval:p.future!==null?p.interval:null}))} reference={points.find(p=>p.future!==null)?.label} annotations={annotations} lines={lines} height={height} summary={granularity+' historical demand and simulated prediction intervals'}/></>;
}
export function Waterfall({start,end,steps,currency=false,height=200}:{start:{label:string;value:number};end:{label:string;value:number};steps:{label:string;value:number}[];currency?:boolean;height?:number}) {
 let running=start.value;
 const points:Point[]=[{label:start.label,total:start.value,increase:null,decrease:null}];
 for(const step of steps){
  const next=running+step.value;
  const range:[number,number]=[Math.min(running,next),Math.max(running,next)];
  points.push({label:step.label,total:null,increase:step.value>=0?range:null,decrease:step.value<0?range:null});
  running=next;
 }
 points.push({label:end.label,total:end.value,increase:null,decrease:null});
 return <Chart points={points} height={height} currency={currency} summary={start.label+' to '+end.label+' with '+steps.map(s=>s.label).join(', ')} lines={[{key:'total',name:'Total',type:'bar',color:'var(--chart-blue)'},{key:'increase',name:'Increase range',type:'bar'},{key:'decrease',name:'Decrease range',type:'bar',color:'var(--chart-orange)'}]}/>;
}
export function Sparkline({values,tone='green'}:{values:number[];tone?:string}) {
 const lo=Math.min(...values), hi=Math.max(...values);
 const coordinates=values.map((v,i)=>`${i*72/Math.max(1,values.length-1)},${22-(v-lo)/Math.max(1,hi-lo)*18}`).join(' ');
 return <svg className={'sparkline spark-'+tone} width="74" height="26" viewBox="-1 0 74 26" aria-hidden="true"><polyline points={coordinates} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round"/></svg>;
}
