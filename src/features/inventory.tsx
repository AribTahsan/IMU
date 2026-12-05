'use client';
import { useState, type FormEvent } from 'react';
import { useSearchParams } from 'next/navigation';
import { Archive, Boxes, CalendarClock, PackagePlus, TriangleAlert, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import type { ColumnDef } from '@tanstack/react-table';
import { Badge, Button, Empty, Field, Overlay, PageHeader, Panel, Select, Stat, Tabs } from '@/components/shared';
import { DataTable } from '@/components/data-table';
import { stock } from '@/lib/calculations';
import { dateLabel, day, DEMO_DATE, downloadCsv, money, number } from '@/lib/format';
import { adjust, id, recordWaste } from '@/lib/services';
import { useBusiness, useImu } from '@/lib/store';
import type { Product } from '@/lib/types';

type Row=Product & {onHand:number;safe:number;expiry:string;risk:string};
const reasons=['Expired','Overstock','Damaged','Spoilage','Preparation waste','Unsold products','Other'];
export function Inventory(){
 const data=useBusiness(),update=useImu(s=>s.update),params=useSearchParams();
 const [view,setView]=useState('Products'),[category,setCategory]=useState('All categories'),[risk,setRisk]=useState('All risks');
 const [detail,setDetail]=useState<string|null>(()=>params.get('item'));
 const [edit,setEdit]=useState<string|null>(null),[movement,setMovement]=useState('');
 const [archive,setArchive]=useState(false);
 const active=data.products.filter(p=>!p.archived),product=data.products.find(p=>p.id===detail);
 const rows:Row[]=active.map(p=>{
   const expiry=data.batches.filter(b=>b.product===p.id&&b.quantity>0).sort((a,b)=>a.expiry.localeCompare(b.expiry))[0]?.expiry??'';
   const onHand=stock(data,p.id),safe=stock(data,p.id,true);
   return {...p,onHand,safe,expiry,risk:expiry&&expiry<DEMO_DATE?'Expired':expiry&&expiry<=day(2)?'Expiring':safe<=p.reorder?'Low stock':safe>p.reorder*3?'Overstock':'Healthy'};
 });
 const cols:ColumnDef<Row>[]=[
  {accessorKey:'name',header:'Product',cell:({row})=><Button variant="ghost" size="small" onClick={()=>setDetail(row.original.id)}>{row.original.name}</Button>},
  {accessorKey:'sku',header:'SKU'},{accessorKey:'category',header:'Category'},
  {accessorKey:'onHand',header:'On hand',cell:({row})=><b>{row.original.onHand}</b>},{accessorKey:'safe',header:'Saleable'},{accessorKey:'reorder',header:'Reorder at'},
  {accessorKey:'expiry',header:'Earliest expiry',cell:({row})=>row.original.expiry?dateLabel(row.original.expiry):'—'},
  {accessorKey:'risk',header:'Stock risk',cell:({row})=><Badge tone={row.original.risk==='Healthy'?'green':row.original.risk==='Expired'?'red':'orange'}>{row.original.risk}</Badge>},
  {accessorKey:'cost',header:'Cost',cell:({row})=>money(row.original.cost)},{accessorKey:'price',header:'Price',cell:({row})=>money(row.original.price)}
 ];
 function save(e:FormEvent<HTMLFormElement>){
  e.preventDefault();const f=new FormData(e.currentTarget),old=data.products.find(p=>p.id===edit);
  const sku=String(f.get('sku')).trim(), name=String(f.get('name')).trim();
  if(!sku||!name){toast.error('Enter a name and SKU.');return;}
  if(data.products.some(p=>p.id!==old?.id&&p.sku.toLowerCase()===sku.toLowerCase())){toast.error('That SKU already exists.');return;}
  const record:Product={id:old?.id??id('P'),name,sku,category:String(f.get('category')).trim(),unit:String(f.get('unit')),cost:Number(f.get('cost')),price:Number(f.get('price')),weight:Number(f.get('weight')),reorder:Number(f.get('reorder')),supplier:String(f.get('supplier')),perishable:f.get('perishable')==='on',archived:old?.archived};
  update(d=>({...d,products:old?d.products.map(p=>p.id===old.id?record:p):[...d.products,record]}));setEdit(null);toast.success(old?'Product updated':'Product added');
 }
 function saveMovement(e:FormEvent<HTMLFormElement>){
  e.preventDefault();const f=new FormData(e.currentTarget),key=String(f.get('product')),qty=Number(f.get('quantity'));
  try{
   update(d=>movement==='Damaged'||movement==='Waste'?recordWaste(d,key,qty,movement==='Damaged'?'Damaged':String(f.get('reason'))):adjust(d,key,qty,movement==='Receive'?'Stock received':'Stock adjusted',String(f.get('expiry')||day(7))));
   setMovement('');toast.success('Inventory updated');
  }catch(err){toast.error((err as Error).message);}
 }
 const editProduct=data.products.find(p=>p.id===edit);
 return <><PageHeader title="Inventory" subtitle="Manage your products, monitor use-by dates, and keep stock movements traceable."><Button variant="outline" onClick={()=>setMovement('Receive')}><Boxes size={16}/> Receive stock</Button><Button onClick={()=>setEdit('new')}><PackagePlus size={16}/> Add product</Button></PageHeader>
 <div className="grid metrics-four"><Stat label="Inventory value" value={money(rows.reduce((sum,p)=>sum+p.onHand*p.cost,0))} icon={Wallet}/><Stat label="Products in stock" value={number(rows.filter(p=>p.onHand>0).length)} icon={Boxes} tone="blue"/><Stat label="Below reorder point" value={number(rows.filter(p=>p.safe<=p.reorder).length)} icon={TriangleAlert} tone="orange"/><Stat label="Expiring or expired" value={number(rows.filter(p=>['Expiring','Expired'].includes(p.risk)).length)} icon={CalendarClock} tone="purple"/></div>
 <Tabs items={['Products','Batch expiry','Movements','Risk matrix']} value={view} onChange={setView}/>
 {view==='Products'&&<Panel title="Product inventory" subtitle="Checkout and waste move stock by earliest eligible expiry first (FEFO)"><div className="filter-row"><Select label="Inventory category" value={category} onChange={setCategory} items={['All categories',...new Set(active.map(p=>p.category))].map(v=>({label:v,value:v}))}/><Select label="Inventory risk" value={risk} onChange={setRisk} items={['All risks','Healthy','Expiring','Expired','Low stock','Overstock'].map(v=>({label:v,value:v}))}/><Button size="small" variant="outline" onClick={()=>setMovement('Adjust')}>Adjust stock</Button><Button size="small" variant="outline" onClick={()=>setMovement('Damaged')}>Record damage</Button><Button size="small" variant="outline" onClick={()=>setMovement('Waste')}>Record waste</Button></div>
 <DataTable rows={rows.filter(p=>(category==='All categories'||p.category===category)&&(risk==='All risks'||p.risk===risk))} columns={cols} select exportRows={list=>downloadCsv('imu-inventory',['SKU','Product','On hand','Saleable','Risk'],list.map(p=>[p.sku,p.name,p.onHand,p.safe,p.risk]))}/></Panel>}
 {view==='Batch expiry'&&<Panel title="Expiry timeline" subtitle="Review expired batches and sell valid earlier-expiring batches first"><DataTable rows={data.batches.filter(b=>b.quantity>0).map(b=>({...b,name:data.products.find(p=>p.id===b.product)?.name??b.product}))} columns={[{accessorKey:'id',header:'Batch'},{accessorKey:'name',header:'Product'},{accessorKey:'quantity',header:'Remaining units'},{accessorKey:'expiry',header:'Expiry',cell:({row})=><Badge tone={row.original.expiry<DEMO_DATE?'red':row.original.expiry<=day(2)?'orange':'green'}>{dateLabel(row.original.expiry)}</Badge>}]}/></Panel>}
 {view==='Movements'&&<Panel title="Stock movements" subtitle="Session sales, receipts, waste and manual adjustments are listed here"><DataTable rows={data.movements.slice().reverse().map(m=>({...m,name:data.products.find(p=>p.id===m.product)?.name??m.product}))} columns={[{accessorKey:'date',header:'Date'},{accessorKey:'name',header:'Product'},{accessorKey:'quantity',header:'Unit change'},{accessorKey:'reason',header:'Reason'}]}/></Panel>}
 {view==='Risk matrix'&&<div className="grid three-cols">{['Low stock','Overstock','Expiring','Expired','Healthy'].map(group=><Panel key={group} title={group}>{rows.filter(p=>p.risk===group).slice(0,8).map(p=><button className="rank-row row-button" onClick={()=>setDetail(p.id)} key={p.id}><div>{p.name}</div><b>{p.onHand} units</b></button>)}{!rows.some(p=>p.risk===group)&&<Empty>No products in this group.</Empty>}</Panel>)}</div>}
 <Overlay open={!!product&&!edit&&!movement&&!archive} onOpenChange={o=>{if(!o)setDetail(null);}} drawer title={product?.name??'Product details'} description={product?.sku+' · '+product?.category}>{product&&<div className="detail-body"><div className="evidence"><div><small>On hand</small><b>{stock(data,product.id)}</b></div><div><small>Saleable</small><b>{stock(data,product.id,true)}</b></div><div><small>Unit cost / price</small><b>{money(product.cost)} / {money(product.price)}</b></div></div><p>{product.perishable?'Perishable':'Shelf stable'} · {data.suppliers.find(s=>s.id===product.supplier)?.name??'Unassigned supplier'}</p><div className="stack-list">{data.batches.filter(b=>b.product===product.id&&b.quantity>0).map(b=><div key={b.id} className="rank-row"><div><strong>{b.id}</strong><small>Use by {dateLabel(b.expiry)}</small></div><b>{b.quantity} units</b></div>)}</div><div className="form-actions"><Button onClick={()=>setEdit(product.id)}>Edit product</Button><Button variant="outline" onClick={()=>setMovement('Adjust')}>Adjust stock</Button><Button variant="outline" onClick={()=>setArchive(true)}><Archive size={15}/> Archive</Button></div></div>}</Overlay>
 <Overlay open={!!edit} onOpenChange={o=>{if(!o)setEdit(null);}} title={editProduct?'Edit product':'Add product'} description="Product and pricing details for this demo business."><form className="form-grid" onSubmit={save} key={edit??'none'}><Field label="Product name"><input name="name" required maxLength={65} defaultValue={editProduct?.name}/></Field><Field label="SKU"><input name="sku" required maxLength={25} defaultValue={editProduct?.sku}/></Field><Field label="Category"><input name="category" required defaultValue={editProduct?.category}/></Field><Field label="Unit"><input name="unit" required defaultValue={editProduct?.unit??'unit'}/></Field><Field label="Cost (BDT)"><input name="cost" type="number" min="0" step=".01" required defaultValue={editProduct?.cost}/></Field><Field label="Price (BDT)"><input name="price" type="number" min="0" step=".01" required defaultValue={editProduct?.price}/></Field><Field label="Weight per unit (kg)"><input name="weight" type="number" min=".001" step=".001" required defaultValue={editProduct?.weight}/></Field><Field label="Reorder level"><input name="reorder" type="number" min="0" required defaultValue={editProduct?.reorder??10}/></Field><Field label="Supplier"><select name="supplier" defaultValue={editProduct?.supplier}>{data.suppliers.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></Field><label><input type="checkbox" name="perishable" defaultChecked={editProduct?.perishable??true}/> Perishable item</label><div className="full"><Button type="submit">Save product</Button></div></form></Overlay>
 <Overlay open={!!movement} onOpenChange={o=>{if(!o)setMovement('');}} title={movement+' stock'} description="Record an inventory movement in the demo ledger."><form className="detail-body" onSubmit={saveMovement} key={movement}><Field label="Product"><select name="product" defaultValue={detail??''} required><option value="">Choose product</option>{active.map(p=><option value={p.id} key={p.id}>{p.name}</option>)}</select></Field><Field label={movement==='Adjust'?'Unit change (negative to remove)':'Quantity'}><input name="quantity" type="number" min={movement==='Adjust'?undefined:1} step={1} required/></Field>{(movement==='Receive'||movement==='Adjust')&&<Field label="New batch use-by date"><input name="expiry" type="date" min={DEMO_DATE} defaultValue={day(7)}/></Field>}{movement==='Waste'&&<Field label="Waste reason"><select name="reason">{reasons.map(r=><option key={r}>{r}</option>)}</select></Field>}<Button type="submit">Record movement</Button></form></Overlay>
 <Overlay open={archive} onOpenChange={setArchive} title="Archive product?" description="Archived products leave the active catalog. Their historical transactions remain in the ledger."><Button disabled={!product} onClick={()=>{update(d=>({...d,products:d.products.map(p=>p.id===detail?{...p,archived:true}:p)}));setArchive(false);setDetail(null);toast.success('Product archived');}}>Archive product</Button></Overlay>
 </>;
}
