<script setup lang="ts">
import { computed, ref } from 'vue';
import { CircleDollarSign, Clock, Plus, ShoppingCart, Target, TrendingUp, Wallet } from '@lucide/vue';
import { change, finance, inRange, performance, previous, series, stock } from '@/lib/calculations';
import { dateLabel, day, DEMO_DATE, money, number, pct } from '@/lib/format';
import { useDemo } from '@/lib/demo';
import { id } from '@/lib/services';
import { notify } from '@/lib/ui';
import type { Expense, Transaction } from '@/lib/types';
import type { Column, Series } from '@/lib/viewTypes';
import PageHeader from '@/components/PageHeader.vue';
import UiPanel from '@/components/UiPanel.vue';
import UiDialog from '@/components/UiDialog.vue';
import MetricCard from '@/components/MetricCard.vue';
import TrendChart from '@/components/TrendChart.vue';
import ShareChart from '@/components/ShareChart.vue';
import DataGrid from '@/components/DataGrid.vue';

const props=defineProps<{mode:'analytics'|'finance'}>();
const demo=useDemo(),category=ref(''),product=ref(''),cell=ref<{day:number;hour:number}|null>(null),tab=ref('Overview'),open=ref(false);
const days=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],hours=Array.from({length:14},(_,i)=>i+8);
const weekday=(date:string)=>new Date(date+'T12:00:00Z').getUTCDay();
const catalog=computed(()=>demo.business.products.filter(p=>!category.value||p.category===category.value));
const filtered=computed(()=>{
 const data=demo.business;
 if(props.mode==='finance'||(!category.value&&!product.value))return data;
 const keys=new Set(catalog.value.filter(p=>!product.value||p.id===product.value).map(p=>p.id));
 return {...data,transactions:data.transactions.flatMap(t=>{
  const items=t.items.filter(i=>keys.has(i.product));if(!items.length)return [];
  const subtotal=items.reduce((sum,i)=>sum+i.price*i.quantity,0),discount=t.subtotal?t.discount/t.subtotal*subtotal:0;
  return [{...t,items,subtotal,discount,total:subtotal-discount}];
 })};
});
const summary=computed(()=>finance(filtered.value,demo.from,demo.to));
const trend=computed(()=>{const prior=previous(demo.from,demo.to);return change(summary.value.revenue,finance(filtered.value,prior.from,prior.to).revenue);});
const transactions=computed(()=>filtered.value.transactions.filter(t=>inRange(t.date,demo.from,demo.to)));
const rows=computed(()=>performance(filtered.value,demo.from,demo.to).filter(p=>props.mode==='finance'||p.sold>0));
const expenses=computed(()=>demo.business.expenses.filter(e=>inRange(e.date,demo.from,demo.to)).slice().reverse());
const grouped=computed(()=>[...new Set(rows.value.map(p=>p.category))].map(name=>({name,value:rows.value.filter(p=>p.category===name).reduce((sum,p)=>sum+p.revenue,0)})));
const expenseGroups=computed(()=>[...new Set(expenses.value.map(e=>e.category))].map(name=>({name,value:expenses.value.filter(e=>e.category===name).reduce((sum,e)=>sum+e.amount,0)})));
const heat=computed(()=>{const grid=Array.from({length:7},()=>Array(14).fill(0) as number[]);for(const t of transactions.value)if(t.hour>=8&&t.hour<=21)grid[weekday(t.date)][t.hour-8]++;return grid;});
const gridMax=computed(()=>Math.max(1,...heat.value.flat()));
const popular=computed(()=>rows.value.slice(0,5));
const correlation=computed(()=>{
 const baskets=transactions.value.map(t=>new Set(t.items.map(i=>i.product))),n=baskets.length;
 return popular.value.map(a=>popular.value.map(b=>{
  const left=baskets.filter(s=>s.has(a.id)).length,right=baskets.filter(s=>s.has(b.id)).length,both=baskets.filter(s=>s.has(a.id)&&s.has(b.id)).length;
  const denominator=Math.sqrt(left*right*(n-left)*(n-right));
  return denominator?number((n*both-left*right)/denominator,2):'—';
 }));
});
const selectedTransactions=computed(()=>cell.value?transactions.value.filter(t=>weekday(t.date)===cell.value?.day&&t.hour===cell.value.hour):[]);
const inventory=computed(()=>demo.business.products.reduce((sum,p)=>sum+stock(demo.business,p.id)*p.cost,0));
const commitment=computed(()=>demo.business.orders.filter(o=>o.status==='Expected').reduce((sum,o)=>sum+o.quantity*o.cost,0));
const purchases=computed(()=>demo.business.orders.filter(o=>o.status==='Received'&&inRange(o.receivedAt??o.date,demo.from,demo.to)).reduce((sum,o)=>sum+o.quantity*o.cost,0));
const cash=computed(()=>summary.value.revenue-summary.value.expenses-purchases.value);
const breakEven=computed(()=>summary.value.margin?(summary.value.expenses+summary.value.loss)/(summary.value.margin/100):0);
const seriesRows=computed(()=>series(filtered.value,demo.from,demo.to));
const bases:Series[]=[{key:'revenue',name:'Revenue',type:'area'},{key:'gross',name:'Gross profit',color:'var(--chart-blue)'}];
const financeLines:Series[]=[{key:'revenue',name:'Revenue',type:'area'},{key:'expenses',name:'Operating expenses',color:'var(--chart-orange)'},{key:'net',name:'Operating profit',color:'var(--chart-blue)'}];
type Ranked=ReturnType<typeof performance>[number];
const productColumns:Column<Ranked>[]=[{key:'name',label:'Product',value:p=>p.name},{key:'sold',label:'Units',value:p=>p.sold},{key:'revenue',label:'Revenue',value:p=>p.revenue},{key:'profit',label:'Gross profit',value:p=>p.profit}];
const expenseColumns:Column<Expense>[]=[{key:'label',label:'Expense',value:e=>e.label},{key:'category',label:'Category',value:e=>e.category},{key:'date',label:'Date',value:e=>e.date},{key:'amount',label:'Amount',value:e=>e.amount}];
const transactionColumns:Column<Transaction>[]=[{key:'id',label:'Transaction',value:t=>t.id},{key:'date',label:'Date',value:t=>dateLabel(t.date)},{key:'method',label:'Payment',value:t=>t.method},{key:'total',label:'Paid',value:t=>t.total}];
function addExpense(event:SubmitEvent){
 const form=new FormData(event.currentTarget as HTMLFormElement),label=String(form.get('label')).trim();
 if(!label)return;
 demo.update(d=>({...d,expenses:[...d.expenses,{id:id('EXP'),label,category:String(form.get('category')),date:String(form.get('date')),amount:Number(form.get('amount'))}]}));
 open.value=false;notify('Expense saved');
}
function budget(event:SubmitEvent){
 const amount=Number(new FormData(event.currentTarget as HTMLFormElement).get('budget'));
 demo.update(d=>({...d,budget:amount}));notify('Budget updated');
}
const maxRevenue=computed(()=>Math.max(1,...rows.value.map(row=>row.revenue)));
</script>
<template>
 <template v-if="mode==='analytics'"><PageHeader title="Business Analytics" subtitle="Explore trends across products, baskets and trading hours." kicker="PERFORMANCE INTELLIGENCE"><select v-model="category" aria-label="Analytics category" @change="product=''"><option value="">All categories</option><option v-for="c in new Set(demo.business.products.map(p=>p.category))" :key="c">{{c}}</option></select><select v-model="product" aria-label="Analytics product"><option value="">All products</option><option v-for="p in catalog" :key="p.id" :value="p.id">{{p.name}}</option></select></PageHeader>
  <div class="grid metrics-four"><MetricCard label="Revenue" :value="money(summary.revenue)" :icon="TrendingUp" :note="trend===null?'No prior-period sales':pct(trend)+' vs. previous period'"/><MetricCard label="Gross profit" :value="money(summary.gross)" :icon="Target" tone="blue"/><MetricCard label="Average order value" :value="money(summary.average)" :icon="ShoppingCart" tone="purple"/><MetricCard label="Transactions" :value="number(summary.orders)" :icon="Clock" tone="orange"/></div>
  <div class="grid dashboard-feature"><UiPanel title="Revenue and gross profit" subtitle="Selected date window"><TrendChart :points="seriesRows" :lines="bases" currency/></UiPanel><UiPanel title="Revenue mix" subtitle="Contribution by product category"><ShareChart :points="grouped" label="Revenue mix by product category"/></UiPanel></div>
  <UiPanel title="Trading-hour heatmap" subtitle="Select a cell to inspect transactions at that weekday and Dhaka hour"><div class="table-scroll"><table class="heatmap"><thead><tr><th>Day</th><th v-for="hour in hours" :key="hour">{{hour}}:00</th></tr></thead><tbody><tr v-for="(row,d) in heat" :key="d"><th>{{days[d]}}</th><td v-for="(value,i) in row" :key="i"><button :aria-label="days[d]+' '+hours[i]+':00 · '+value+' transactions'" :style="{background:'color-mix(in srgb,var(--accent) '+Math.round(value/gridMax*64)+'%,var(--surface-sub))',color:value/gridMax>.75?'var(--heat-contrast)':'var(--text)'}" @click="cell={day:d,hour:hours[i]}">{{value||'·'}}</button></td></tr></tbody></table></div></UiPanel>
  <div class="grid two-cols"><UiPanel title="Product performance" subtitle="Compare units, revenue and gross profit"><DataGrid :rows="rows" :columns="productColumns" :page-size="6" :row-key="row=>row.id"><template #revenue="{row}">{{money(row.revenue)}}</template><template #profit="{row}">{{money(row.profit)}}</template></DataGrid></UiPanel>
  <UiPanel title="Revenue versus margin" subtitle="Bubble size represents units sold"><div v-if="!rows.length" class="empty">No matching sales.</div><svg v-else class="vue-scatter" viewBox="0 0 470 230" role="img" aria-label="Product revenue versus gross margin"><g v-for="value in [0,25,50,75,100]" :key="value"><line x1="42" x2="457" :y1="205-value*1.78" :y2="205-value*1.78" stroke="var(--line)" stroke-dasharray="3 4"/><text x="2" :y="209-value*1.78" fill="var(--muted)" font-size="11">{{value}}%</text></g><circle v-for="row in rows" :key="row.id" :cx="42+row.revenue/maxRevenue*407" :cy="205-Math.max(0,row.revenue?row.profit/row.revenue*100:0)*1.78" :r="Math.min(12,3+Math.sqrt(row.sold)/3)" fill="var(--chart-purple)" opacity=".75"><title>{{row.name}} · {{money(row.revenue)}} · {{pct(row.revenue?row.profit/row.revenue*100:0)}}</title></circle></svg></UiPanel></div>
  <div class="grid two-cols"><UiPanel title="Product purchase correlations" subtitle="Phi correlation across baskets for top-selling products"><div class="table-scroll"><table class="heatmap"><thead><tr><th>Product</th><th v-for="p in popular" :key="p.id" :title="p.name">{{p.sku}}</th></tr></thead><tbody><tr v-for="(p,i) in popular" :key="p.id"><th>{{p.name}}</th><td v-for="(v,j) in correlation[i]" :key="j"><span class="badge" :class="i===j?'tone-green':'tone-blue'">{{v}}</span></td></tr></tbody></table></div><p class="muted spaced">Positive values indicate products appeared together more often than expected from their individual frequencies.</p></UiPanel><UiPanel title="Day-of-week mix"><TrendChart :points="heat.map((row,i)=>({label:days[i],morning:row.slice(0,5).reduce((a,b)=>a+b,0),later:row.slice(5).reduce((a,b)=>a+b,0)}))" :lines="[{key:'morning',name:'Morning',type:'bar'},{key:'later',name:'Afternoon and evening',type:'bar'}]"/></UiPanel></div>
  <UiDialog :open="!!cell" :title="cell?days[cell.day]+' · '+cell.hour+':00':'Trading hour'" description="Transactions in the selected date window" drawer @close="cell=null"><DataGrid :rows="selectedTransactions" :columns="transactionColumns" :row-key="t=>t.id"><template #total="{row}">{{money(row.total)}}</template></DataGrid></UiDialog>
 </template>
 <template v-else><PageHeader title="Financial Intelligence" subtitle="See how revenue, inventory costs and operating expenses shape your business."><button class="button button-primary" @click="open=true"><Plus :size="16"/> Add expense</button></PageHeader>
  <div class="grid metrics-four"><MetricCard label="Revenue" :value="money(summary.revenue)" :icon="CircleDollarSign"/><MetricCard label="Gross profit" :value="money(summary.gross)" :icon="TrendingUp" tone="blue" :note="pct(summary.margin)+' gross margin'"/><MetricCard label="Operating expenses" :value="money(summary.expenses)" :icon="Wallet" tone="purple"/><MetricCard label="Net operating profit" :value="money(summary.net)" :icon="Target" tone="orange"/></div>
  <div class="tabs"><button v-for="view in ['Overview','Income and expenses','Profitability','Cash flow','Budget','Financial health']" :key="view" :aria-pressed="tab===view" @click="tab=view">{{view}}</button></div>
  <div v-if="tab==='Overview'||tab==='Income and expenses'" class="grid dashboard-feature"><UiPanel title="Revenue and operating costs"><TrendChart :points="seriesRows" :lines="financeLines" currency/></UiPanel><UiPanel title="Operating expense breakdown"><ShareChart :points="expenseGroups" label="Operating expense breakdown by category"/></UiPanel></div>
  <div v-if="tab==='Overview'||tab==='Profitability'" class="grid two-cols"><UiPanel title="Profit and inventory position"><div class="evidence"><div v-for="[label,value] in [['Cost of goods sold',summary.cogs],['Discarded stock',summary.loss],['On-hand inventory capital',inventory],['Open supplier commitments',commitment],['Break-even sales estimate',breakEven]]" :key="label"><small>{{label}}</small><b>{{money(Number(value))}}</b></div></div><p class="muted">Break-even sales uses the current gross margin to cover observed operating expense and discarded stock costs.</p></UiPanel><UiPanel title="Product profitability"><DataGrid :rows="rows" :columns="productColumns" :page-size="5" :row-key="p=>p.id"><template #revenue="{row}">{{money(row.revenue)}}</template><template #profit="{row}">{{money(row.profit)}}</template></DataGrid></UiPanel></div>
  <UiPanel v-if="tab==='Income and expenses'||tab==='Overview'" title="Expense ledger"><DataGrid :rows="expenses" :columns="expenseColumns" :row-key="e=>e.id"><template #amount="{row}">{{money(row.amount)}}</template></DataGrid></UiPanel>
  <UiPanel v-if="tab==='Cash flow'" title="Illustrative cash flow" subtitle="Sales less operating costs and received purchase value"><div class="evidence"><div><small>Estimated movement this period</small><b>{{money(cash)}}</b></div><div><small>Received purchases in this period</small><b>{{money(purchases)}}</b></div></div><TrendChart :points="Array.from({length:8},(_,i)=>({label:dateLabel(day(i,demo.to)),projected:Math.round(cash+(cash/Math.max(7,seriesRows.length*2))*i)}))" :lines="[{key:'projected',name:'Illustrative projection',dashed:true,color:'var(--chart-purple)'}]" currency/><p class="muted">This simplified movement assumes payment at sale and receipt. Opening cash and bank balances are unavailable.</p></UiPanel>
  <UiPanel v-if="tab==='Budget'" title="Operating expense budget" subtitle="Compare the budget with expenses in the selected reporting period"><form class="form-actions" @submit.prevent="budget"><label class="field">Budget amount (BDT)<input name="budget" type="number" min="0" :value="demo.business.budget" required></label><button class="button button-primary" type="submit">Save budget</button></form><div class="evidence"><div><small>Current budget</small><b>{{money(demo.business.budget)}}</b></div><div><small>Remaining budget</small><b>{{money(demo.business.budget-summary.expenses)}}</b></div></div></UiPanel>
  <UiPanel v-if="tab==='Financial health'" title="Operating health indicators" subtitle="Illustrative thresholds for the demo workspace"><div class="evidence"><div><small>Gross margin · demo target 40%</small><b>{{pct(summary.margin)}}</b></div><div><small>Net operating margin</small><b>{{pct(summary.revenue?summary.net/summary.revenue*100:0)}}</b></div><div><small>Operating profit after recorded waste</small><b>{{money(summary.net)}}</b></div></div><RouterLink class="text-link" to="/dashboard/recommendations">Review savings opportunities</RouterLink></UiPanel>
  <UiDialog :open="open" title="Add operating expense" description="Enter an expense for this demo business." @close="open=false"><form class="form-grid" @submit.prevent="addExpense"><label class="field">Expense name<input name="label" required maxlength="70"></label><label class="field">Category<select name="category"><option v-for="c in ['Labor','Utilities','Rent','Supplies','Transport','Other']" :key="c">{{c}}</option></select></label><label class="field">Amount (BDT)<input name="amount" type="number" min=".01" step=".01" required></label><label class="field">Expense date<input name="date" type="date" :value="DEMO_DATE" required></label><button class="button button-primary" type="submit">Save expense</button></form></UiDialog>
 </template>
</template>
<style scoped>.vue-scatter{width:100%;height:auto;max-height:270px}</style>
