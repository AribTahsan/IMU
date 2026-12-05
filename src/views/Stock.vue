<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute } from 'vue-router';
import { Boxes, CalendarClock, PackagePlus, TriangleAlert, Wallet } from '@lucide/vue';
import { stock } from '@/lib/calculations';
import { dateLabel, day, DEMO_DATE, downloadCsv, money } from '@/lib/format';
import { adjust, id, recordWaste } from '@/lib/services';
import { useDemo } from '@/lib/demo';
import { attempt, notify } from '@/lib/ui';
import type { InventoryBatch, Product, StockMovement } from '@/lib/types';
import type { Column } from '@/lib/viewTypes';
import PageHeader from '@/components/PageHeader.vue';
import UiPanel from '@/components/UiPanel.vue';
import UiDialog from '@/components/UiDialog.vue';
import MetricCard from '@/components/MetricCard.vue';
import DataGrid from '@/components/DataGrid.vue';
type Row=Product & {onHand:number;safe:number;expiry:string;risk:string};
const demo=useDemo(), route=useRoute();
const view=ref('Products'),category=ref('All categories'),risk=ref('All risks');
const detail=ref(String(route.query.item??'')),edit=ref(''),movement=ref(''),archive=ref(false);
const reasons=['Expired','Overstock','Damaged','Spoilage','Preparation waste','Unsold products','Other'];
const risks=['Healthy','Expiring','Expired','Low stock','Overstock'];
const active=computed(()=>demo.business.products.filter(p=>!p.archived));
const product=computed(()=>demo.business.products.find(p=>p.id===detail.value));
const editProduct=computed(()=>demo.business.products.find(p=>p.id===edit.value));
const rows=computed<Row[]>(()=>active.value.map(p=>{
 const expiry=demo.business.batches.filter(b=>b.product===p.id&&b.quantity>0).map(b=>b.expiry).sort()[0]??'';
 const onHand=stock(demo.business,p.id),safe=stock(demo.business,p.id,true);
 return {...p,onHand,safe,expiry,risk:expiry&&expiry<DEMO_DATE?'Expired':expiry&&expiry<=day(2)?'Expiring':safe<=p.reorder?'Low stock':safe>p.reorder*3?'Overstock':'Healthy'};
}));
const filtered=computed(()=>rows.value.filter(p=>(category.value==='All categories'||p.category===category.value)&&(risk.value==='All risks'||p.risk===risk.value)));
const cols:Column<Row>[]=[
 {key:'name',label:'Product',value:p=>p.name},{key:'sku',label:'SKU',value:p=>p.sku},{key:'category',label:'Category',value:p=>p.category},{key:'onHand',label:'On hand',value:p=>p.onHand},{key:'safe',label:'Saleable',value:p=>p.safe},{key:'reorder',label:'Reorder at',value:p=>p.reorder},{key:'expiry',label:'Earliest expiry',value:p=>p.expiry},{key:'risk',label:'Stock risk',value:p=>p.risk},{key:'cost',label:'Cost',value:p=>p.cost},{key:'price',label:'Price',value:p=>p.price}
];
const productName=(key:string)=>demo.business.products.find(p=>p.id===key)?.name??key;
const batchCols:Column<InventoryBatch>[]=[{key:'id',label:'Batch',value:b=>b.id},{key:'product',label:'Product',value:b=>productName(b.product)},{key:'quantity',label:'Remaining units',value:b=>b.quantity},{key:'expiry',label:'Expiry',value:b=>b.expiry}];
const movementCols:Column<StockMovement>[]=[{key:'date',label:'Date',value:m=>m.date},{key:'product',label:'Product',value:m=>productName(m.product)},{key:'quantity',label:'Unit change',value:m=>m.quantity},{key:'reason',label:'Reason',value:m=>m.reason}];
function saveProduct(event:SubmitEvent){
 const f=new FormData(event.currentTarget as HTMLFormElement),old=editProduct.value,name=String(f.get('name')).trim(),sku=String(f.get('sku')).trim(),category=String(f.get('category')).trim();
 if(!name||!sku||!category){notify('Enter a name, SKU and category.',true);return;}
 if(demo.business.products.some(p=>p.id!==old?.id&&p.sku.toLowerCase()===sku.toLowerCase())){notify('That SKU already exists.',true);return;}
 const p:Product={id:old?.id??id('P'),name,sku,category,unit:String(f.get('unit')),cost:Number(f.get('cost')),price:Number(f.get('price')),weight:Number(f.get('weight')),reorder:Number(f.get('reorder')),supplier:String(f.get('supplier')),perishable:f.has('perishable'),archived:old?.archived};
 demo.update(d=>({...d,products:old?d.products.map(item=>item.id===old.id?p:item):[...d.products,p]}));
 edit.value='';notify(old?'Product updated':'Product added');
}
function saveMovement(event:SubmitEvent){
 const f=new FormData(event.currentTarget as HTMLFormElement),key=String(f.get('product')),quantity=Number(f.get('quantity'));
 attempt(()=>{demo.update(d=>movement.value==='Damaged'||movement.value==='Waste'?recordWaste(d,key,quantity,movement.value==='Damaged'?'Damaged':String(f.get('reason'))):adjust(d,key,quantity,movement.value==='Receive'?'Stock received':'Stock adjusted',String(f.get('expiry')||day(7))));movement.value='';notify('Inventory updated');});
}
function archiveProduct(){demo.update(d=>({...d,products:d.products.map(p=>p.id===detail.value?{...p,archived:true}:p)}));archive.value=false;detail.value='';notify('Product archived');}
function closeDetail(){if(!edit.value&&!movement.value&&!archive.value)detail.value='';}
function exportStock(records:Row[]){downloadCsv('imu-inventory',['SKU','Product','On hand','Saleable','Risk'],records.map(p=>[p.sku,p.name,p.onHand,p.safe,p.risk]));}
</script>
<template>
 <PageHeader title="Inventory" subtitle="Manage your products, monitor use-by dates, and keep stock movements traceable."><button type="button" class="button button-outline" @click="movement='Receive'"><Boxes :size="16"/> Receive stock</button><button type="button" class="button button-primary" @click="edit='new'"><PackagePlus :size="16"/> Add product</button></PageHeader>
 <div class="grid metrics-four"><MetricCard label="Inventory value" :value="money(rows.reduce((sum,p)=>sum+p.onHand*p.cost,0))" :icon="Wallet"/><MetricCard label="Products in stock" :value="String(rows.filter(p=>p.onHand>0).length)" :icon="Boxes" tone="blue"/><MetricCard label="Below reorder point" :value="String(rows.filter(p=>p.safe<=p.reorder).length)" :icon="TriangleAlert" tone="orange"/><MetricCard label="Expiring or expired" :value="String(rows.filter(p=>['Expiring','Expired'].includes(p.risk)).length)" :icon="CalendarClock" tone="purple"/></div>
 <div class="tabs" aria-label="Views"><button v-for="tab in ['Products','Batch expiry','Movements','Risk matrix']" :key="tab" :aria-pressed="tab===view" @click="view=tab">{{tab}}</button></div>
 <UiPanel v-if="view==='Products'" title="Product inventory" subtitle="Checkout and waste move stock by earliest eligible expiry first (FEFO)"><div class="filter-row"><select v-model="category" aria-label="Inventory category"><option>All categories</option><option v-for="c in new Set(active.map(p=>p.category))" :key="c">{{c}}</option></select><select v-model="risk" aria-label="Inventory risk"><option>All risks</option><option v-for="r in risks" :key="r">{{r}}</option></select><button class="button button-outline button-small" @click="movement='Adjust'">Adjust stock</button><button class="button button-outline button-small" @click="movement='Damaged'">Record damage</button><button class="button button-outline button-small" @click="movement='Waste'">Record waste</button></div>
  <DataGrid :rows="filtered" :columns="cols" :row-key="p=>p.id" selectable exportable @export="exportStock"><template #name="{row}"><button class="button button-ghost button-small" @click="detail=row.id">{{row.name}}</button></template><template #expiry="{row}">{{row.expiry?dateLabel(row.expiry):'—'}}</template><template #risk="{row}"><span class="badge" :class="row.risk==='Healthy'?'tone-green':row.risk==='Expired'?'tone-red':'tone-orange'">{{row.risk}}</span></template><template #cost="{row}">{{money(row.cost)}}</template><template #price="{row}">{{money(row.price)}}</template></DataGrid>
 </UiPanel>
 <UiPanel v-else-if="view==='Batch expiry'" title="Expiry timeline" subtitle="Review expired batches and sell valid earlier-expiring batches first"><DataGrid :rows="demo.business.batches.filter(b=>b.quantity>0)" :columns="batchCols" :row-key="b=>b.id"><template #expiry="{row}"><span class="badge" :class="row.expiry<DEMO_DATE?'tone-red':row.expiry<=day(2)?'tone-orange':'tone-green'">{{dateLabel(row.expiry)}}</span></template></DataGrid></UiPanel>
 <UiPanel v-else-if="view==='Movements'" title="Stock movements" subtitle="Session sales, receipts, waste and manual adjustments"><DataGrid :rows="[...demo.business.movements].reverse()" :columns="movementCols" :row-key="m=>m.id"/></UiPanel>
 <div v-else class="grid three-cols"><UiPanel v-for="r in risks" :key="r" :title="r"><button v-for="p in rows.filter(p=>p.risk===r).slice(0,8)" :key="p.id" class="rank-row row-button" @click="detail=p.id"><div>{{p.name}}</div><b>{{p.onHand}} units</b></button><p v-if="!rows.some(p=>p.risk===r)" class="empty">No products in this group.</p></UiPanel></div>
 <UiDialog :open="!!product&&!edit&&!movement&&!archive" :title="product?.name??'Product details'" :description="product?.sku+' · '+product?.category" drawer @close="closeDetail">
  <div v-if="product" class="detail-body"><div class="evidence"><div><small>On hand</small><b>{{stock(demo.business,product.id)}}</b></div><div><small>Saleable</small><b>{{stock(demo.business,product.id,true)}}</b></div><div><small>Unit cost / price</small><b>{{money(product.cost)}} / {{money(product.price)}}</b></div></div><p>{{product.perishable?'Perishable':'Shelf stable'}} · {{demo.business.suppliers.find(s=>s.id===product?.supplier)?.name??'Unassigned supplier'}}</p><div v-for="batch in demo.business.batches.filter(b=>b.product===product?.id&&b.quantity>0)" :key="batch.id" class="rank-row"><div><strong>{{batch.id}}</strong><small>Use by {{dateLabel(batch.expiry)}}</small></div><b>{{batch.quantity}} units</b></div><div class="form-actions"><button class="button button-primary" @click="edit=product.id">Edit product</button><button class="button button-outline" @click="movement='Adjust'">Adjust stock</button><button class="button button-outline" @click="archive=true">Archive</button></div></div>
 </UiDialog>
 <UiDialog :open="!!edit" :title="editProduct?'Edit product':'Add product'" description="Product and pricing details for this demo business." @close="edit=''"><form :key="edit" class="form-grid" @submit.prevent="saveProduct">
  <label class="field">Product name<input name="name" required maxlength="65" :value="editProduct?.name"></label><label class="field">SKU<input name="sku" required maxlength="25" :value="editProduct?.sku"></label><label class="field">Category<input name="category" required :value="editProduct?.category"></label><label class="field">Unit<input name="unit" required :value="editProduct?.unit??'unit'"></label><label class="field">Cost (BDT)<input name="cost" type="number" min="0" step=".01" required :value="editProduct?.cost"></label><label class="field">Price (BDT)<input name="price" type="number" min="0" step=".01" required :value="editProduct?.price"></label><label class="field">Weight per unit (kg)<input name="weight" type="number" min=".001" step=".001" required :value="editProduct?.weight"></label><label class="field">Reorder level<input name="reorder" type="number" min="0" required :value="editProduct?.reorder??10"></label><label class="field">Supplier<select name="supplier" :value="editProduct?.supplier??demo.business.suppliers[0]?.id"><option v-for="s in demo.business.suppliers" :key="s.id" :value="s.id">{{s.name}}</option></select></label><label><input type="checkbox" name="perishable" :checked="editProduct?.perishable??true"> Perishable item</label><div class="full"><button class="button button-primary" type="submit">Save product</button></div>
 </form></UiDialog>
 <UiDialog :open="!!movement" :title="movement+' stock'" description="Record an inventory movement in the demo ledger." @close="movement=''"><form :key="movement" class="detail-body" @submit.prevent="saveMovement"><label class="field">Product<select name="product" :value="detail" required><option value="">Choose product</option><option v-for="p in active" :key="p.id" :value="p.id">{{p.name}}</option></select></label><label class="field">{{movement==='Adjust'?'Unit change (negative to remove)':'Quantity'}}<input name="quantity" type="number" :min="movement==='Adjust'?undefined:1" step="1" required></label><label v-if="movement==='Receive'||movement==='Adjust'" class="field">New batch use-by date<input name="expiry" type="date" :min="DEMO_DATE" :value="day(7)"></label><label v-if="movement==='Waste'" class="field">Waste reason<select name="reason"><option v-for="reason in reasons" :key="reason">{{reason}}</option></select></label><button class="button button-primary" type="submit">Record movement</button></form></UiDialog>
 <UiDialog :open="archive" title="Archive product?" description="Archived products leave the active catalog. Historical records remain in the ledger." @close="archive=false"><button class="button button-primary" :disabled="!product" @click="archiveProduct">Archive product</button></UiDialog>
</template>
