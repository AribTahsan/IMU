import { forecast, finance, stock, performance } from './calculations';
import { DEMO_DATE, day, money, number } from './format';
import type { AdvisorMessage, BusinessData, InventoryBatch, Transaction } from './types';

export const id = (prefix:string) => prefix+'-'+crypto.randomUUID().slice(0,8).toUpperCase();
export type SaleDraft = { quantities:Record<string,number>; discount:number; tax:number; method:string };
export function consume(batches:InventoryBatch[], product:string, quantity:number, safe:boolean) {
  const candidates=batches.filter(b=>b.product===product&&(!safe||b.expiry>=DEMO_DATE)).sort((a,b)=>a.expiry.localeCompare(b.expiry));
  if(candidates.reduce((sum,b)=>sum+b.quantity,0)<quantity) throw new Error('There is insufficient eligible stock.');
  const remaining=new Map<string,number>();
  let left=quantity;
  for(const batch of candidates) {
    const used=Math.min(left,batch.quantity);
    remaining.set(batch.id,batch.quantity-used);
    left-=used;
    if (!left) break;
  }
  return batches.map(b=>remaining.has(b.id)?{...b,quantity:remaining.get(b.id)!}:b);
}
export function saleQuote(data:BusinessData,draft:SaleDraft) {
  const items=Object.entries(draft.quantities).flatMap(([key,quantity])=>{
    const product=data.products.find(p=>p.id===key&&!p.archived);
    return product&&Number.isInteger(quantity)&&quantity>0?[{product:key,name:product.name,quantity,price:product.price,cost:product.cost}]:[];
  });
  const subtotal=items.reduce((sum,i)=>sum+i.price*i.quantity,0);
  const discount=Math.round(subtotal*(Math.min(100,Math.max(0,draft.discount||0)))/100);
  const tax=Math.round((subtotal-discount)*Math.min(30,Math.max(0,draft.tax||0))/100);
  return {items,subtotal,discount,tax,total:subtotal-discount+tax};
}
export function checkout(data:BusinessData,draft:SaleDraft):{transaction:Transaction; data:BusinessData} {
  const quote=saleQuote(data,draft);
  if(!quote.items.length) throw new Error('Add a product to the order first.');
  let batches=data.batches;
  for(const item of quote.items) batches=consume(batches,item.product,item.quantity,true);
  const transaction={...quote,id:id('TX'),date:DEMO_DATE,hour:16,method:draft.method};
  return {transaction,data:{...data,batches,transactions:[...data.transactions,transaction],movements:[...data.movements,...quote.items.map(i=>({id:id('MOV'),product:i.product,quantity:-i.quantity,date:DEMO_DATE,reason:'Sale '+transaction.id}))],activity:[{id:transaction.id,label:'Sale recorded · '+money(transaction.total),date:DEMO_DATE},...data.activity]}};
}
export function adjust(data:BusinessData,product:string,quantity:number,reason:string,expiry=day(7)):BusinessData {
  if(!Number.isInteger(quantity)||quantity===0||!data.products.some(p=>p.id===product)) throw new Error('Enter a valid, nonzero whole quantity.');
  const batches=quantity<0?consume(data.batches,product,-quantity,false):[...data.batches,{id:id('BATCH'),product,quantity,expiry}];
  return {...data,batches,movements:[...data.movements,{id:id('MOV'),product,quantity,reason,date:DEMO_DATE}],activity:[{id:id('ACT'),label:reason,date:DEMO_DATE},...data.activity]};
}
export function recordWaste(data:BusinessData,productId:string,quantity:number,reason:string) {
  const p=data.products.find(p=>p.id===productId);
  if(!p||quantity<=0) throw new Error('Choose a product and enter a positive quantity.');
  const next=adjust(data,p.id,-quantity,'Waste · '+reason);
  return {...next,waste:[...data.waste,{id:id('W'),product:p.id,quantity,weight:p.weight*quantity,loss:p.cost*quantity,reason,date:DEMO_DATE}]};
}
export function receive(data:BusinessData, orderId:string) {
  const order=data.orders.find(p=>p.id===orderId);
  if(!order || order.status==='Received') throw new Error('This purchase order has already been received or is unavailable.');
  const next=adjust(data,order.product,order.quantity,'Purchase received · '+order.id);
  return {...next,orders:data.orders.map(p=>p.id===orderId?{...p,status:'Received' as const,receivedAt:DEMO_DATE}:p)};
}
export type AdvisorContext = { route:string; from:string; to:string };
export interface AdvisorService { respond(question:string, data:BusinessData, context:AdvisorContext):Promise<AdvisorMessage> }
export function answer(question:string,data:BusinessData,context:AdvisorContext):AdvisorMessage {
  const q=question.toLowerCase();
  const response={id:'M-'+(question.length)+'-'+data.transactions.length,question};
  const summary=finance(data,context.from,context.to);
  if(/tomorrow|forecast|produce|demand/.test(q)) {
    const p=performance(data,context.from,context.to)[0];
    const expected=forecast(data,p?.id??'',1).at(-1)!;
    return {...response,answer:`For ${p?.name??'your catalog'}, the simulated forecast suggests approximately ${expected.estimate} units tomorrow. Compare this with saleable stock before deciding what to prepare.`,evidence:[{label:'Prediction range',value:expected.interval.join('–')+' units'},{label:'Saleable stock',value:String(stock(data,p?.id??'',true))}],link:'forecasting'};
  }
  if(/waste|sustain|carbon/.test(q)) {
    const totals=new Map<string,number>();
    data.waste.filter(w=>w.date>=context.from&&w.date<=context.to).forEach(w=>totals.set(w.product,(totals.get(w.product)??0)+w.weight));
    const highest=[...totals].sort((a,b)=>b[1]-a[1])[0];
    const name=data.products.find(p=>p.id===highest?.[0])?.name;
    return {...response,answer:name?`${name} accounts for the largest recorded waste by weight in this period. Review batch timing and how much is left at closing.`:'There is no recorded waste in this date range.',evidence:[{label:'Recorded waste',value:number(summary.weight,1)+' kg'},{label:'Cost of discarded stock',value:money(summary.loss)}],link:'waste'};
  }
  if(/inventory|stock|expir|sell/.test(q)) {
    const batch=data.batches.filter(b=>b.quantity>0&&b.expiry>=DEMO_DATE).sort((a,b)=>a.expiry.localeCompare(b.expiry))[0];
    return {...response,answer:batch?`Review the ${data.products.find(p=>p.id===batch.product)?.name} batch first. It has ${batch.quantity} units with a use-by date of ${batch.expiry}. Verify safe condition before selling.`:'There are no currently eligible batches to prioritize.',link:'inventory'};
  }
  if(/profit|revenue|margin|sales|expense|cost/.test(q)) {
    const ranked=performance(data,context.from,context.to).filter(p=>p.revenue>0).sort((a,b)=>a.profit/a.revenue-b.profit/b.revenue);
    const lowest=ranked[0];
    return {...response,answer:lowest?`Review ${lowest.name}. It has the lowest gross margin among products that sold in this period. Labor and utilities are tracked separately as operating expenses.`:'Record sales to evaluate margins in this period.',evidence:[{label:'Gross profit',value:money(summary.gross)},{label:'Operating expenses',value:money(summary.expenses)}],link:'finance'};
  }
  if(/what if|what happens|scenario|reduce production/.test(q)) return {...response,answer:'Open the simulator to compare a production change with the baseline. You can set demand and the share of unsold units ultimately discarded.',link:'simulator'};
  return {...response,answer:'The demo advisor can explain sales, demand forecasts, inventory, cost and waste using this business’s sample records. Try asking about one of those topics.'};
}
export const mockAdvisor:AdvisorService={async respond(question,data,context){ await new Promise(resolve=>setTimeout(resolve,520)); return {...answer(question,data,context),id:id('M')}; }};
