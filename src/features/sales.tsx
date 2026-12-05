'use client';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { CreditCard, Package, Plus, ReceiptText, ShoppingCart, TrendingUp } from 'lucide-react';
import { toast } from 'sonner';
import type { ColumnDef } from '@tanstack/react-table';
import { Badge, Button, CsvPreview, Demo, Empty, Field, Overlay, PageHeader, Panel, Select, Stat, Tabs } from '@/components/shared';
import { Chart, Donut } from '@/components/charts';
import { DataTable } from '@/components/data-table';
import { finance, inRange, performance, series, stock } from '@/lib/calculations';
import { dateLabel, downloadCsv, money, number } from '@/lib/format';
import { checkout, saleQuote } from '@/lib/services';
import { useBusiness, useImu } from '@/lib/store';
import type { Transaction } from '@/lib/types';

const methods=['Cash','bKash','Card','Nagad'];
export function Sales(){const data=useBusiness();return <SalesWorkspace key={data.business.id}/>;}
function SalesWorkspace(){
 const data=useBusiness(),update=useImu(s=>s.update),from=useImu(s=>s.from),to=useImu(s=>s.to);
 const params=useSearchParams();
 const [view,setView]=useState('Transactions'),[receiptId,setReceipt]=useState<string|null>(()=>params.get('item'));
 const [method,setMethod]=useState('All payments'),[category,setCategory]=useState('All categories'),[search,setSearch]=useState('');
 const [quantities,setQuantities]=useState<Record<string,number>>({}),[discount,setDiscount]=useState(0),[tax,setTax]=useState(0),[payment,setPayment]=useState('Cash');
 const [confirm,setConfirm]=useState(false);
 const draft={quantities,discount,tax,method:payment};
 const quote=saleQuote(data,draft);
 const products=data.products.filter(p=>!p.archived);
 const filtered=data.transactions.filter(t=>inRange(t.date,from,to)&&(method==='All payments'||t.method===method)).slice().reverse();
 const current=finance(data,from,to);
 const receipt=data.transactions.find(t=>t.id===receiptId);
 const paymentRows=methods.map(name=>({name,value:filtered.filter(t=>t.method===name).reduce((a,t)=>a+t.subtotal-t.discount,0)}));
 const columns=useMemo<ColumnDef<Transaction>[]>(()=>[
  {accessorKey:'id',header:'Transaction',cell:({row})=><Button size="small" variant="ghost" onClick={()=>setReceipt(row.original.id)}>{row.original.id}</Button>},
  {accessorKey:'date',header:'Date',cell:({row})=>dateLabel(row.original.date)},
  {accessorKey:'hour',header:'Hour',cell:({row})=>row.original.hour+':00'},
  {accessorKey:'method',header:'Payment',cell:({row})=><Badge>{row.original.method}</Badge>},
  {accessorKey:'subtotal',header:'Subtotal',cell:({row})=>money(row.original.subtotal)},
  {accessorKey:'total',header:'Total paid',cell:({row})=><b>{money(row.original.total)}</b>}
 ],[]);
 function setQuantity(product:string,quantity:number){
  setQuantities(q=>({...q,[product]:Math.min(stock(data,product,true),Math.max(0,Math.floor(quantity||0)))}));
 }
 function complete(){
  try {
   let receipt='';
   update(d=>{const result=checkout(d,draft);receipt=result.transaction.id;return result.data;});
   setReceipt(receipt);setQuantities({});setDiscount(0);setTax(0);setConfirm(false);
   toast.success('Demo sale completed. Inventory updated.');
  }catch(error){toast.error((error as Error).message);}
 }
 const catalog=products.filter(p=>(category==='All categories'||p.category===category)&&p.name.toLowerCase().includes(search.trim().toLowerCase()));
 return <><PageHeader title="Sales & POS" subtitle="Track sales, explore transaction patterns, and complete a simulated checkout."><Button onClick={()=>setView('Point of sale')}><ShoppingCart size={16}/> New sale</Button></PageHeader>
 <div className="grid three-cols"><Stat label="Sales revenue" value={money(current.revenue)} icon={TrendingUp}/><Stat label="Completed transactions" value={number(current.orders)} icon={ReceiptText} tone="blue"/><Stat label="Average order value" value={money(current.average)} icon={CreditCard} tone="purple"/></div>
 <Tabs items={['Transactions','Point of sale','Manual entry','Insights']} value={view} onChange={setView}/>
 {view==='Transactions'&&<Panel title="Transaction history" subtitle="Search by transaction ID, date, or payment method" actions={<Select label="Payment filter" value={method} onChange={setMethod} items={['All payments',...methods].map(v=>({value:v,label:v}))}/>}>
 <div><CsvPreview label="Preview sales CSV"/><pre className="csv-preview" hidden/></div><DataTable rows={filtered} columns={columns} exportRows={rows=>downloadCsv('imu-sales',['Transaction','Date','Payment','Subtotal','Discount','Tax','Total'],rows.map(t=>[t.id,t.date,t.method,t.subtotal,t.discount,t.tax,t.total]))}/></Panel>}
 {view==='Insights'&&<><div className="grid two-cols"><Panel title="Sales revenue over time"><Chart points={series(data,from,to)} currency lines={[{key:'revenue',name:'Revenue',type:'area'}]}/></Panel><Panel title="Payment distribution" subtitle="Revenue by payment method in the current filter"><Donut points={paymentRows} label="Revenue by payment method"/></Panel><Panel title="Peak sales hours"><Chart points={Array.from({length:14},(_,i)=>({label:(i+8)+':00',count:filtered.filter(t=>t.hour===i+8).length}))} lines={[{key:'count',name:'Orders',type:'bar'}]}/></Panel><Panel title="Top product sales"><div className="stack-list">{performance(data,from,to).slice(0,7).map(p=><div className="rank-row" key={p.id}><div><strong>{p.name}</strong><small>{p.sold} units</small></div><b>{money(p.revenue)}</b></div>)}</div></Panel></div></>}
 {(view==='Point of sale'||view==='Manual entry')&&<div className="grid dashboard-feature"><Panel title={view==='Manual entry'?'Manual sale entry':'Product catalog'} subtitle="Only unexpired stock is available for checkout" actions={<Demo/>}>
 <div className="filter-row"><input aria-label="Search products" placeholder="Search products…" value={search} onChange={e=>setSearch(e.target.value)}/><Select label="Product category" value={category} onChange={setCategory} items={['All categories',...new Set(products.map(p=>p.category))].map(v=>({value:v,label:v}))}/></div>
 {view==='Manual entry'?<div className="stack-list">{catalog.map(p=><div className="rank-row" key={p.id}><div><strong>{p.name}</strong><small>{money(p.price)} · {stock(data,p.id,true)} saleable</small></div><input type="number" className="quantity-input" aria-label={'Quantity '+p.name} min={0} max={stock(data,p.id,true)} value={quantities[p.id]??0} onChange={e=>setQuantity(p.id,e.target.valueAsNumber)}/></div>)}</div>:<div className="product-grid">{catalog.map((p,i)=>{const count=stock(data,p.id,true);return <div className="product-card" key={p.id}><span className={'tile tone-'+['green','purple','blue','orange'][i%4]}><Package size={17}/></span><strong>{p.name}</strong><small>{p.category} · {count} available</small><div><b>{money(p.price)}</b><Button variant="outline" size="icon" aria-label={'Add '+p.name} disabled={count<=(quantities[p.id]??0)} onClick={()=>setQuantity(p.id,(quantities[p.id]??0)+1)}><Plus size={15}/></Button></div></div>;})}</div>}{!catalog.length&&<Empty>No matching products.</Empty>}</Panel>
 <Panel title="Current order" subtitle={quote.items.length+' product lines'} className="order-panel">{quote.items.map(item=><div className="rank-row" key={item.product}><div><strong>{item.name}</strong><small>{money(item.price)} each</small></div><input type="number" className="quantity-input" aria-label={'Cart quantity '+item.name} min={0} value={item.quantity} onChange={e=>setQuantity(item.product,e.target.valueAsNumber)}/><b>{money(item.price*item.quantity)}</b></div>)}{!quote.items.length&&<Empty>Add an item to start an order.</Empty>}
 <div className="form-grid spaced"><Field label="Discount (%)"><input type="number" min="0" max="100" value={discount} onChange={e=>setDiscount(e.target.valueAsNumber||0)}/></Field><Field label="Tax (%)"><input type="number" min="0" max="30" value={tax} onChange={e=>setTax(e.target.valueAsNumber||0)}/></Field><Field label="Payment method"><Select label="Checkout payment" value={payment} onChange={setPayment} items={methods.map(v=>({value:v,label:v}))}/></Field></div><SaleTotals quote={quote}/><Button disabled={!quote.items.length} onClick={()=>setConfirm(true)}><ReceiptText size={16}/> Preview checkout</Button></Panel></div>}
 <Overlay open={confirm} onOpenChange={setConfirm} title="Confirm demo checkout" description="This records a simulated sale and consumes stock from eligible batches."><div className="detail-body"><p>{quote.items.reduce((sum,i)=>sum+i.quantity,0)} units · {payment} · {money(quote.total)}</p><Button onClick={complete}>Complete demo sale</Button></div></Overlay>
 <Overlay open={!!receipt} onOpenChange={o=>{if(!o)setReceipt(null);}} title="Receipt preview" description={receipt?.id+' · Demo transaction'}>{receipt&&<div className="detail-body"><b>{data.business.name} · {dateLabel(receipt.date)} · {receipt.method}</b>{receipt.items.map(i=><div key={i.product} className="rank-row"><div>{i.quantity} × {i.name}</div><b>{money(i.price*i.quantity)}</b></div>)}<SaleTotals quote={receipt}/><Button className="no-print" variant="outline" onClick={()=>window.print()}>Print receipt</Button></div>}</Overlay>
 </>;
}
function SaleTotals({quote}:{quote:{subtotal:number;discount:number;tax:number;total:number}}){return <dl className="sale-totals">{Object.entries(quote).filter(([k])=>['subtotal','discount','tax','total'].includes(k)).sort(([a],[b])=>['subtotal','discount','tax','total'].indexOf(a)-['subtotal','discount','tax','total'].indexOf(b)).map(([name,value])=><div key={name}><dt>{name}</dt><dd>{money(value)}</dd></div>)}</dl>;}
