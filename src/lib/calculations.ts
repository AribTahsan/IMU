import { addDays, differenceInCalendarDays, format, parseISO } from 'date-fns';
import { factors } from './seed';
import { dateLabel, day, DEMO_DATE } from './format';
import type { BusinessData, Forecast, ScenarioInput } from './types';

export const stock = (data: BusinessData, id: string, safe = false) => data.batches.reduce((sum,b)=>sum+(b.product===id && (!safe || b.expiry>=DEMO_DATE) ? b.quantity : 0),0);
export const inRange = (date: string, from: string, to: string) => date >= from && date <= to;
export function finance(data: BusinessData, from: string, to: string) {
  const transactions=data.transactions.filter(t=>inRange(t.date,from,to));
  const revenue=transactions.reduce((sum,t)=>sum+t.subtotal-t.discount,0);
  const cogs=transactions.reduce((sum,t)=>sum+t.items.reduce((total,item)=>total+item.cost*item.quantity,0),0);
  const expenses=data.expenses.filter(e=>inRange(e.date,from,to)).reduce((sum,e)=>sum+e.amount,0);
  const waste=data.waste.filter(e=>inRange(e.date,from,to));
  const loss=waste.reduce((sum,e)=>sum+e.loss,0);
  const weight=waste.reduce((sum,e)=>sum+e.weight,0);
  const gross=revenue-cogs;
  const net=gross-expenses-loss;
  return {revenue,cogs,expenses,gross,net,loss,weight,margin:revenue?gross/revenue*100:0,orders:transactions.length,average:transactions.length?revenue/transactions.length:0,units:transactions.reduce((sum,t)=>sum+t.items.reduce((a,i)=>a+i.quantity,0),0)};
}
export function carbon(data: BusinessData, from: string, to: string) {
  return factors.map(factor=>{
    const activity=factor.id==='waste' ? finance(data,from,to).weight : data.resources.filter(r=>r.factor===factor.id && inRange(r.date,from,to)).reduce((sum,r)=>sum+r.quantity,0);
    return {label:factor.label,amount:activity*factor.value,activity,factor};
  });
}
export const carbonTotal = (data: BusinessData, from: string, to: string) => carbon(data,from,to).reduce((sum,row)=>sum+row.amount,0);
export function previous(from: string,to: string) {
  const size=differenceInCalendarDays(parseISO(to),parseISO(from))+1;
  return {from:day(-size,from),to:day(-1,from)};
}
export const change = (value: number, before: number) => before === 0 ? null : (value-before)/before*100;
export function series(data: BusinessData, from: string, to: string, buckets=12) {
  const length=Math.max(1,differenceInCalendarDays(parseISO(to),parseISO(from))+1);
  const size=Math.max(1,Math.ceil(length/buckets));
  const points=[];
  for(let offset=0;offset<length;offset+=size) {
    const start=day(offset,from);
    const end=day(Math.min(length-1,offset+size-1),from);
    points.push({label:dateLabel(start),date:start,...finance(data,start,end),forecast:null as number|null});
  }
  return points;
}
export function performance(data:BusinessData, from:string,to:string) {
  const byId=new Map(data.products.map(p=>[p.id,{...p,sold:0,revenue:0,profit:0}]));
  data.transactions.filter(t=>inRange(t.date,from,to)).forEach(t=>t.items.forEach(i=>{
    const p=byId.get(i.product);
    if (!p) return;
    const revenue=i.quantity*i.price*(t.subtotal?1-t.discount/t.subtotal:1);
    p.sold+=i.quantity; p.revenue+=revenue; p.profit+=revenue-i.quantity*i.cost;
  }));
  return [...byId.values()].sort((a,b)=>b.revenue-a.revenue);
}
export const confidenceRange = (value: number): [number,number] => [Math.max(0,Math.round(value*.78)),Math.ceil(value*1.22)];
export function forecast(data:BusinessData, product:string, horizon:number, granularity='Daily'):Forecast[] {
  const values = new Map<string,number>();
  const interval = granularity==='Hourly'?1:granularity==='Weekly'?7:granularity==='Monthly'?30:1;
  const key = (offset:number) => day(offset);
  for(const t of data.transactions) {
    const k=granularity==='Hourly'?String(t.hour):t.date;
    const amount=t.items.filter(i=>!product || i.product===product).reduce((sum,i)=>sum+i.quantity,0);
    values.set(k,(values.get(k)??0)+amount);
  }
  const historical=(offset:number)=>Array.from({length:interval},(_,i)=>values.get(key(offset*interval-i))??0).reduce((a,b)=>a+b,0);
  const total=Array.from({length:21},(_,i)=>values.get(day(-i))??0).reduce((a,b)=>a+b,0);
  const average=total/21;
  const points:Forecast[]=[];
  const count=granularity==='Hourly'?9:interval===30?3:interval===7?5:10;
  const futureCount=granularity==='Hourly'?Math.min(horizon,8):Math.max(1,Math.ceil(horizon/interval));
  for(let offset=1-count;offset<=futureCount;offset++) {
    const date=key(offset*interval);
    const hour=14+offset;
    const today=data.transactions.filter(t=>t.date===DEMO_DATE && t.hour===hour).flatMap(t=>t.items).filter(i=>!product||i.product===product).reduce((a,b)=>a+b.quantity,0);
    const actual=offset<=0?(granularity==='Hourly'?today:historical(offset)):null;
    const effects=data.signals.filter(s=>s.date<=date && s.date>key((offset-1)*interval)).reduce((sum,s)=>sum+s.impact,0);
    const estimate=granularity==='Hourly' ? Math.round((values.get(String(hour))??0)/104) : Math.round(average*interval*(1+Math.sin(offset*1.04)*.13+effects/100));
    points.push({date,label:granularity==='Hourly'?`${String(hour%24).padStart(2,'0')}:00`:dateLabel(date),actual,estimate,future:offset>=0?estimate:null,interval:confidenceRange(estimate)});
  }
  return points;
}
export function accuracy(points:Forecast[]) {
  const history=points.filter(p=>p.actual!==null);
  const n=history.length||1;
  const errors=history.map(p=>p.estimate-(p.actual??0));
  const absolute=errors.reduce((sum,e)=>sum+Math.abs(e),0);
  const actual=history.reduce((sum,p)=>sum+(p.actual??0),0);
  return {mae:absolute/n,rmse:Math.sqrt(errors.reduce((sum,e)=>sum+e*e,0)/n),wape:actual?absolute/actual*100:0,bias:errors.reduce((a,b)=>a+b,0)/n,coverage:history.filter(p=>(p.actual??0)>=p.interval[0]&&(p.actual??0)<=p.interval[1]).length/n*100};
}
export function simulate(input:ScenarioInput, weight:number) {
  const v=(key:keyof ScenarioInput,limit=Infinity)=>Math.min(limit,Math.max(0,Number.isFinite(input[key])?input[key]:0));
  const available=Math.floor(v('produced')+v('purchased'));
  const units=Math.min(available,Math.floor(v('demand')));
  const unsold=available-units;
  const discarded=Math.min(unsold,Math.round(unsold*v('wasteRate',100)/100));
  const revenue=units*v('price')*(1-v('discount',100)/100);
  const capital=available*v('cost');
  const gross=revenue-units*v('cost');
  const operating=v('hours',24)*90+v('energy')*12;
  const waste=discarded*Math.max(0,weight);
  return {revenue,gross,operating,units,unsold,discarded,waste,emissions:waste*2.5+v('energy')*.59,capital,contribution:revenue-capital-operating};
}
export function uniqueOpportunity(data:BusinessData) {
  const groups=new Map<string,number>();
  data.recommendations.filter(r=>r.status!=='Dismissed' && r.status!=='Completed').forEach(r=>groups.set(r.group,Math.max(groups.get(r.group)??0,r.impact)));
  return [...groups.values()].reduce((a,b)=>a+b,0);
}
export const localDateOffset=(date:string,offset:number)=>format(addDays(parseISO(date),offset),'yyyy-MM-dd');
