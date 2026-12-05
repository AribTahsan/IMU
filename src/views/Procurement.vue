<script setup lang="ts">
import { computed, ref } from 'vue';
import { Boxes, Clock, Plus, Truck, Wallet } from '@lucide/vue';
import { stock } from '@/lib/calculations';
import { dateLabel, day, money } from '@/lib/format';
import { id, receive } from '@/lib/services';
import { useDemo } from '@/lib/demo';
import { attempt, notify } from '@/lib/ui';
import type { PurchaseOrder, Supplier } from '@/lib/types';
import type { Column } from '@/lib/viewTypes';
import PageHeader from '@/components/PageHeader.vue';
import UiPanel from '@/components/UiPanel.vue';
import UiDialog from '@/components/UiDialog.vue';
import MetricCard from '@/components/MetricCard.vue';
import DataGrid from '@/components/DataGrid.vue';
defineProps<{mode:'purchases'|'suppliers'}>();
const demo=useDemo(),status=ref('All statuses'),edit=ref(''),prefill=ref(''),receipt=ref(''),supplier=ref('');
const order=computed(()=>demo.business.orders.find(o=>o.id===edit.value));
const pending=computed(()=>demo.business.orders.find(o=>o.id===receipt.value));
const selected=computed(()=>demo.business.suppliers.find(s=>s.id===supplier.value));
const products=computed(()=>demo.business.products.filter(p=>!p.archived));
const suggestions=computed(()=>products.value.filter(p=>stock(demo.business,p.id,true)<=p.reorder).slice(0,5));
const productName=(key:string)=>demo.business.products.find(p=>p.id===key)?.name??key;
const supplierName=(key:string)=>demo.business.suppliers.find(s=>s.id===key)?.name??key;
const prefilled=computed(()=>products.value.find(p=>p.id===prefill.value));
const cost=(orders:PurchaseOrder[])=>orders.reduce((sum,o)=>sum+o.quantity*o.cost,0);
const count=(supplier:string)=>demo.business.orders.filter(o=>o.supplier===supplier).length;
const openCost=(supplier:string)=>cost(demo.business.orders.filter(o=>o.supplier===supplier&&o.status==='Expected'));
const purchaseColumns:Column<PurchaseOrder>[]=[{key:'id',label:'Order',value:o=>o.id},{key:'product',label:'Product',value:o=>productName(o.product)},{key:'supplier',label:'Supplier',value:o=>supplierName(o.supplier)},{key:'date',label:'Delivery date',value:o=>o.date},{key:'quantity',label:'Units',value:o=>o.quantity},{key:'value',label:'Value',value:o=>o.quantity*o.cost},{key:'status',label:'Status',value:o=>o.status},{key:'actions',label:'Actions'}];
const supplierColumns:Column<Supplier>[]=[{key:'name',label:'Supplier',value:s=>s.name},{key:'lead',label:'Lead days',value:s=>s.lead},{key:'reliability',label:'Delivery reliability (%)',value:s=>s.reliability},{key:'products',label:'Products',value:s=>demo.business.products.filter(p=>p.supplier===s.id).length},{key:'orders',label:'Purchase orders',value:s=>count(s.id)},{key:'open',label:'Open commitments',value:s=>openCost(s.id)}];
function create(product=''){prefill.value=product;edit.value='new';}
function save(event:SubmitEvent){
 const f=new FormData(event.currentTarget as HTMLFormElement),existing=order.value;
 const next:PurchaseOrder={id:existing?.id??id('PO'),product:String(f.get('product')),supplier:String(f.get('supplier')),quantity:Number(f.get('quantity')),cost:Number(f.get('cost')),date:String(f.get('date')),status:String(f.get('status')) as PurchaseOrder['status']};
 demo.update(d=>({...d,orders:existing?d.orders.map(o=>o.id===existing.id?next:o):[next,...d.orders]}));edit.value='';notify('Purchase order saved');
}
function confirmReceipt(){
 const key=pending.value?.id;if(!key)return;
 attempt(()=>{demo.update(d=>receive(d,key));receipt.value='';notify('Purchase received and stock updated');});
}
</script>
<template>
 <template v-if="mode==='purchases'"><PageHeader title="Purchases" subtitle="Plan restocking, manage incoming deliveries, and receive orders into inventory."><button type="button" class="button button-primary" @click="create()"><Plus :size="16"/> New purchase order</button></PageHeader>
 <div class="grid three-cols"><MetricCard label="Expected deliveries" :value="String(demo.business.orders.filter(o=>o.status==='Expected').length)" :icon="Truck" tone="blue"/><MetricCard label="Open purchase commitments" :value="money(cost(demo.business.orders.filter(o=>o.status==='Expected')))" :icon="Wallet"/><MetricCard label="Received purchase value" :value="money(cost(demo.business.orders.filter(o=>o.status==='Received')))" :icon="Boxes" tone="purple"/></div>
 <UiPanel title="Purchase orders" subtitle="Receiving an order adds a batch and updates purchase capital."><template #actions><select v-model="status" aria-label="Order status"><option>All statuses</option><option>Draft</option><option>Expected</option><option>Received</option></select></template>
  <DataGrid :rows="demo.business.orders.filter(o=>status==='All statuses'||o.status===status)" :columns="purchaseColumns" :row-key="o=>o.id"><template #value="{row}">{{money(row.quantity*row.cost)}}</template><template #status="{row}"><span class="badge" :class="row.status==='Received'?'tone-green':'tone-orange'">{{row.status}}</span></template><template #actions="{row}"><div v-if="row.status!=='Received'" class="form-actions"><button class="button button-outline button-small" @click="prefill='';edit=row.id">Edit</button><button class="button button-primary button-small" @click="receipt=row.id">Receive</button></div></template></DataGrid>
 </UiPanel>
 <UiPanel title="Suggested restocking" subtitle="Products at or below their saleable-stock reorder point"><div v-for="p in suggestions" :key="p.id" class="rank-row"><span class="tile tone-orange"><Clock :size="15"/></span><div><strong>{{p.name}}</strong><small>{{stock(demo.business,p.id,true)}} saleable · reorder point {{p.reorder}}</small></div><button class="button button-outline button-small" @click="create(p.id)">Draft order</button></div><p v-if="!suggestions.length" class="empty">Saleable stock is above the reorder point.</p></UiPanel>
 <UiDialog :open="!!edit" :title="order?'Edit purchase order':'New purchase order'" description="Set the proposed quantity, supplier, cost and delivery date." @close="edit=''"><form :key="edit" class="form-grid" @submit.prevent="save"><label class="field">Product<select name="product" :value="order?.product??prefill" required><option value="">Choose product</option><option v-for="p in products" :key="p.id" :value="p.id">{{p.name}}</option></select></label><label class="field">Supplier<select name="supplier" required :value="order?.supplier??prefilled?.supplier??demo.business.suppliers[0]?.id"><option v-for="s in demo.business.suppliers" :key="s.id" :value="s.id">{{s.name}}</option></select></label><label class="field">Units ordered<input name="quantity" type="number" min="1" required :value="order?.quantity??24"></label><label class="field">Unit cost (BDT)<input name="cost" type="number" min="0" step=".01" required :value="order?.cost??prefilled?.cost"></label><label class="field">Delivery date<input name="date" type="date" required :value="order?.date??day(2)"></label><label class="field">Order status<select name="status" :value="order?.status??'Draft'"><option>Draft</option><option>Expected</option></select></label><button class="button button-primary" type="submit">Save order</button></form></UiDialog>
 <UiDialog :open="!!pending" title="Receive purchase order" :description="(pending?.id??'')+' · Adds stock to the demo inventory'" @close="receipt=''"><div v-if="pending" class="detail-body"><p>{{pending.quantity}} units · {{money(pending.quantity*pending.cost)}} purchase value</p><button type="button" class="button button-primary" @click="confirmReceipt">Confirm stock receipt</button></div></UiDialog></template>
 <template v-else><PageHeader title="Suppliers" subtitle="Review supply costs, lead times and delivery consistency."/><div class="grid three-cols"><UiPanel v-for="s in demo.business.suppliers" :key="s.id" :title="s.name" :subtitle="s.area"><template #actions><span class="tile tone-green"><Truck :size="17"/></span></template><div class="evidence"><div><small>Lead time</small><b>{{s.lead}} days</b></div><div><small>Sample reliability</small><b>{{s.reliability}}%</b></div></div><button class="button button-outline" @click="supplier=s.id">Supplier details</button></UiPanel></div>
 <UiPanel title="Supplier comparison" subtitle="Open figures are order commitments in the sample ledger"><DataGrid :rows="demo.business.suppliers" :columns="supplierColumns" :row-key="s=>s.id"><template #open="{row}">{{money(openCost(row.id))}}</template></DataGrid></UiPanel>
 <UiDialog :open="!!selected" :title="selected?.name??'Supplier details'" description="Synthetic supplier profile and purchase records." drawer @close="supplier=''"><div v-if="selected" class="detail-body"><span class="badge tone-neutral">Environmental records unavailable</span><div v-for="p in demo.business.products.filter(p=>p.supplier===selected?.id)" :key="p.id" class="rank-row"><div><strong>{{p.name}}</strong><small>{{p.sku}}</small></div><b>{{money(p.cost)}}</b></div><h3>Purchase history</h3><div v-for="o in demo.business.orders.filter(o=>o.supplier===selected?.id)" :key="o.id" class="rank-row"><div><strong>{{o.id}}</strong><small>{{dateLabel(o.date)}} · {{o.status}}</small></div><b>{{money(o.cost*o.quantity)}}</b></div><RouterLink class="text-link" to="/dashboard/purchases">Open purchasing</RouterLink></div></UiDialog></template>
</template>
