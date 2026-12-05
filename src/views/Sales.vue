<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute } from 'vue-router';
import { CreditCard, Package, Plus, ReceiptText, ShoppingCart, TrendingUp } from '@lucide/vue';
import { finance, inRange, performance, series, stock } from '@/lib/calculations';
import { dateLabel, downloadCsv, money, number } from '@/lib/format';
import { checkout, saleQuote } from '@/lib/services';
import type { Transaction } from '@/lib/types';
import type { Column } from '@/lib/viewTypes';
import { useDemo } from '@/lib/demo';
import { attempt, notify } from '@/lib/ui';
import PageHeader from '@/components/PageHeader.vue';
import UiPanel from '@/components/UiPanel.vue';
import UiDialog from '@/components/UiDialog.vue';
import MetricCard from '@/components/MetricCard.vue';
import DataGrid from '@/components/DataGrid.vue';
import CsvPreview from '@/components/CsvPreview.vue';
import TrendChart from '@/components/TrendChart.vue';
import ShareChart from '@/components/ShareChart.vue';

const demo=useDemo(),route=useRoute();
const view=ref('Transactions'),receiptId=ref(String(route.query.item??'')),confirm=ref(false);
const method=ref('All payments'),category=ref('All categories'),search=ref('');
const quantities=ref<Record<string,number>>({}),discount=ref(0),tax=ref(0),payment=ref('Cash');
const methods=['Cash','bKash','Card','Nagad'];
const draft=computed(()=>({quantities:quantities.value,discount:Number(discount.value),tax:Number(tax.value),method:payment.value}));
const quote=computed(()=>saleQuote(demo.business,draft.value));
const receipt=computed(()=>demo.business.transactions.find(t=>t.id===receiptId.value));
const products=computed(()=>demo.business.products.filter(p=>!p.archived));
const catalog=computed(()=>products.value.filter(p=>(category.value==='All categories'||p.category===category.value)&&p.name.toLowerCase().includes(search.value.trim().toLowerCase())));
const filtered=computed(()=>demo.business.transactions.filter(t=>inRange(t.date,demo.from,demo.to)&&(method.value==='All payments'||t.method===method.value)).slice().reverse());
const summary=computed(()=>finance(demo.business,demo.from,demo.to));
const paymentRows=computed(()=>methods.map(name=>({name,value:filtered.value.filter(t=>t.method===name).reduce((sum,t)=>sum+t.subtotal-t.discount,0)})));
const columns:Column<Transaction>[]=[
 {key:'id',label:'Transaction',value:t=>t.id},{key:'date',label:'Date',value:t=>t.date},{key:'hour',label:'Hour',value:t=>t.hour},{key:'method',label:'Payment',value:t=>t.method},{key:'subtotal',label:'Subtotal',value:t=>t.subtotal},{key:'total',label:'Total paid',value:t=>t.total}
];
const totalKeys=['subtotal','discount','tax','total'] as const;
function setQuantity(product:string,value:number){quantities.value[product]=Math.min(stock(demo.business,product,true),Math.max(0,Math.floor(value||0)));}
function inputNumber(event:Event){return (event.target as HTMLInputElement).valueAsNumber;}
function complete(){
 attempt(()=>{
  const result=checkout(demo.business,draft.value);
  demo.update(()=>result.data);
  receiptId.value=result.transaction.id;quantities.value={};discount.value=0;tax.value=0;confirm.value=false;
  notify('Demo sale completed. Inventory updated.');
 });
}
function exportSales(rows:Transaction[]){downloadCsv('imu-sales',['Transaction','Date','Payment','Subtotal','Discount','Tax','Total'],rows.map(t=>[t.id,t.date,t.method,t.subtotal,t.discount,t.tax,t.total]));}
const print=()=>window.print();
</script>
<template>
 <PageHeader title="Sales &amp; POS" subtitle="Track sales, explore transaction patterns, and complete a simulated checkout."><button type="button" class="button button-primary" @click="view='Point of sale'"><ShoppingCart :size="16"/> New sale</button></PageHeader>
 <div class="grid three-cols"><MetricCard label="Sales revenue" :value="money(summary.revenue)" :icon="TrendingUp"/><MetricCard label="Completed transactions" :value="number(summary.orders)" :icon="ReceiptText" tone="blue"/><MetricCard label="Average order value" :value="money(summary.average)" :icon="CreditCard" tone="purple"/></div>
 <div class="tabs" aria-label="Views"><button v-for="tab in ['Transactions','Point of sale','Manual entry','Insights']" :key="tab" type="button" :aria-pressed="view===tab" @click="view=tab">{{tab}}</button></div>
 <UiPanel v-if="view==='Transactions'" title="Transaction history" subtitle="Search by transaction ID, date, or payment method">
  <template #actions><select v-model="method" aria-label="Payment filter"><option>All payments</option><option v-for="m in methods" :key="m">{{m}}</option></select></template>
  <CsvPreview label="Preview sales CSV"/>
  <DataGrid class="spaced" :rows="filtered" :columns="columns" :row-key="t=>t.id" exportable @export="exportSales">
   <template #id="{row}"><button type="button" class="button button-small button-ghost" @click="receiptId=row.id">{{row.id}}</button></template><template #date="{row}">{{dateLabel(row.date)}}</template><template #hour="{row}">{{row.hour}}:00</template><template #method="{row}"><span class="badge tone-neutral">{{row.method}}</span></template><template #subtotal="{row}">{{money(row.subtotal)}}</template><template #total="{row}"><b>{{money(row.total)}}</b></template>
  </DataGrid>
 </UiPanel>
 <div v-else-if="view==='Insights'" class="grid two-cols">
  <UiPanel title="Sales revenue over time"><TrendChart :points="series(demo.business,demo.from,demo.to)" :lines="[{key:'revenue',name:'Revenue',type:'area'}]" currency/></UiPanel>
  <UiPanel title="Payment distribution" subtitle="Revenue by payment method in the current filter"><ShareChart :points="paymentRows" label="Revenue by payment method"/></UiPanel>
  <UiPanel title="Peak sales hours"><TrendChart :points="Array.from({length:14},(_,i)=>({label:(i+8)+':00',count:filtered.filter(t=>t.hour===i+8).length}))" :lines="[{key:'count',name:'Orders',type:'bar'}]"/></UiPanel>
  <UiPanel title="Top product sales"><div v-for="p in performance(demo.business,demo.from,demo.to).slice(0,7)" :key="p.id" class="rank-row"><div><strong>{{p.name}}</strong><small>{{p.sold}} units</small></div><b>{{money(p.revenue)}}</b></div></UiPanel>
 </div>
 <div v-else class="grid dashboard-feature"><UiPanel :title="view==='Manual entry'?'Manual sale entry':'Product catalog'" subtitle="Only unexpired stock is available for checkout">
  <template #actions><span class="badge tone-demo">Demo mode</span></template>
  <div class="filter-row"><input v-model="search" aria-label="Search products" placeholder="Search products…"><select v-model="category" aria-label="Product category"><option>All categories</option><option v-for="c in new Set(products.map(p=>p.category))" :key="c">{{c}}</option></select></div>
  <div v-if="view==='Manual entry'" class="stack-list"><div v-for="p in catalog" :key="p.id" class="rank-row"><div><strong>{{p.name}}</strong><small>{{money(p.price)}} · {{stock(demo.business,p.id,true)}} saleable</small></div><input type="number" class="quantity-input" :aria-label="'Quantity '+p.name" min="0" :max="stock(demo.business,p.id,true)" :value="quantities[p.id]??0" @change="setQuantity(p.id,inputNumber($event))"></div></div>
  <div v-else class="product-grid"><div v-for="(p,i) in catalog" :key="p.id" class="product-card"><span class="tile" :class="'tone-'+['green','purple','blue','orange'][i%4]"><Package :size="17"/></span><strong>{{p.name}}</strong><small>{{p.category}} · {{stock(demo.business,p.id,true)}} available</small><div><b>{{money(p.price)}}</b><button type="button" class="button button-outline button-icon" :aria-label="'Add '+p.name" :disabled="stock(demo.business,p.id,true)<=(quantities[p.id]??0)" @click="setQuantity(p.id,(quantities[p.id]??0)+1)"><Plus :size="15"/></button></div></div></div>
  <p v-if="!catalog.length" class="empty">No matching products.</p>
 </UiPanel>
 <UiPanel title="Current order" :subtitle="quote.items.length+' product lines'" class="order-panel"><div v-for="item in quote.items" :key="item.product" class="rank-row"><div><strong>{{item.name}}</strong><small>{{money(item.price)}} each</small></div><input type="number" class="quantity-input" :aria-label="'Cart quantity '+item.name" min="0" :value="item.quantity" @change="setQuantity(item.product,inputNumber($event))"><b>{{money(item.price*item.quantity)}}</b></div><p v-if="!quote.items.length" class="empty">Add an item to start an order.</p>
  <div class="form-grid spaced"><label class="field">Discount (%)<input v-model.number="discount" type="number" min="0" max="100"></label><label class="field">Tax (%)<input v-model.number="tax" type="number" min="0" max="30"></label><label class="field">Payment method<select v-model="payment" aria-label="Checkout payment"><option v-for="p in methods" :key="p">{{p}}</option></select></label></div>
  <dl class="sale-totals"><div v-for="key in totalKeys" :key="key"><dt>{{key}}</dt><dd>{{money(quote[key])}}</dd></div></dl><button type="button" class="button button-primary" :disabled="!quote.items.length" @click="confirm=true"><ReceiptText :size="16"/> Preview checkout</button>
 </UiPanel></div>
 <UiDialog :open="confirm" title="Confirm demo checkout" description="This records a simulated sale and consumes stock from eligible batches." @close="confirm=false"><div class="detail-body"><p>{{quote.items.reduce((sum,i)=>sum+i.quantity,0)}} units · {{payment}} · {{money(quote.total)}}</p><button type="button" class="button button-primary" @click="complete">Complete demo sale</button></div></UiDialog>
 <UiDialog :open="!!receipt" title="Receipt preview" :description="receipt?.id+' · Demo transaction'" @close="receiptId=''"><div v-if="receipt" class="detail-body"><b>{{demo.business.business.name}} · {{dateLabel(receipt.date)}} · {{receipt.method}}</b><div v-for="i in receipt.items" :key="i.product" class="rank-row"><div>{{i.quantity}} × {{i.name}}</div><b>{{money(i.price*i.quantity)}}</b></div><dl class="sale-totals"><div v-for="key in totalKeys" :key="key"><dt>{{key}}</dt><dd>{{money(receipt[key])}}</dd></div></dl><button type="button" class="button button-outline no-print" @click="print">Print receipt</button></div></UiDialog>
</template>
