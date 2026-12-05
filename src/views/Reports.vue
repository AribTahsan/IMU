<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute } from 'vue-router';
import { Download, FileText, Plus, Printer } from '@lucide/vue';
import { accuracy, carbon, finance, forecast, stock } from '@/lib/calculations';
import { dateLabel, DEMO_DATE, downloadCsv, money, number, pct } from '@/lib/format';
import { useDemo } from '@/lib/demo';
import { id } from '@/lib/services';
import type { BusinessData, Report } from '@/lib/types';
import { notify } from '@/lib/ui';
import PageHeader from '@/components/PageHeader.vue';
import UiPanel from '@/components/UiPanel.vue';
const templates=['Daily business briefing','Weekly performance report','Monthly financial report','Inventory report','Waste analysis report','Sustainability report','Forecast accuracy report','Supplier report'];
function reportRows(data:BusinessData,r:Report):(number|string)[][]{
 const f=finance(data,r.from,r.to);
 switch(r.type){
  case 'Inventory report':return data.products.filter(p=>!p.archived).map(p=>[p.name,stock(data,p.id),p.cost*stock(data,p.id)]);
  case 'Waste analysis report':return data.waste.filter(w=>w.date>=r.from&&w.date<=r.to).map(w=>[data.products.find(p=>p.id===w.product)?.name??w.product,number(w.weight,2)+' kg',w.loss]);
  case 'Sustainability report':return carbon(data,r.from,r.to).map(c=>[c.label,number(c.activity,2)+' '+c.factor.unit,number(c.amount,2)+' kg CO₂e']);
  case 'Forecast accuracy report':{const a=accuracy(forecast(data,'',7));return [['Mean absolute error',number(a.mae,1),'units'],['Weighted absolute percentage error',pct(a.wape),'simulated evaluation'],['Prediction interval coverage',pct(a.coverage),'simulated evaluation']];}
  case 'Supplier report':return data.suppliers.map(s=>[s.name,s.lead+' days',s.reliability+'% demo reliability']);
  default:return [['Revenue',money(f.revenue),'Sales after discounts, before tax'],['Cost of goods sold',money(f.cogs),'Historical item costs'],['Gross profit',money(f.gross),pct(f.margin)+' gross margin'],['Operating expenses',money(f.expenses),'Recorded operating expenses'],['Waste loss',money(f.loss),number(f.weight,2)+' kg recorded'],['Net operating profit',money(f.net),'After waste loss and operating expense'],['Transactions',f.orders,'Completed orders']];
 }
}
const demo=useDemo(),route=useRoute(),type=ref(templates[0]),selected=ref(String(route.query.item??''));
const from=ref(demo.from),to=ref(demo.to);
const report=computed(()=>demo.business.reports.find(r=>r.id===selected.value));
const rows=computed(()=>report.value?reportRows(demo.business,report.value):[]);
function generate(){
 if(from.value>to.value){notify('The start date must precede the end date.',true);return;}
 const entry={id:id('REP'),type:type.value,from:from.value,to:to.value,date:DEMO_DATE};
 demo.update(d=>({...d,reports:[entry,...d.reports]}));selected.value=entry.id;notify('Report generated');
}
function download(){if(report.value)downloadCsv(report.value.type.toLowerCase().replaceAll(' ','-'),['Metric or record','Value','Detail'],rows.value);}
const print=()=>window.print();
</script>
<template>
 <PageHeader title="Reports" subtitle="Prepare printable summaries and export tables from the shared demo records."/>
 <div class="grid dashboard-feature"><UiPanel class="no-print" title="Generate a report" subtitle="Choose a template and timeframe"><template #actions><FileText :size="17"/></template><form class="form-grid" @submit.prevent="generate"><label class="field full">Report template<select v-model="type"><option v-for="t in templates" :key="t">{{t}}</option></select></label><label class="field">Report start date<input v-model="from" type="date" required></label><label class="field">Report end date<input v-model="to" type="date" :min="from" required></label><button class="button button-primary" type="submit"><Plus :size="15"/> Generate report</button></form></UiPanel>
 <UiPanel class="no-print" title="Report history" subtitle="Generated in this browser"><button v-for="r in demo.business.reports.slice(0,8)" :key="r.id" class="rank-row row-button" @click="selected=r.id"><div><strong>{{r.type}}</strong><small>{{dateLabel(r.from)}} – {{dateLabel(r.to)}}</small></div><span class="badge" :class="r.id===selected?'tone-green':'tone-neutral'">{{r.id===selected?'Selected':'Open'}}</span></button><p v-if="!demo.business.reports.length" class="empty">Generate your first report to see it here.</p></UiPanel></div>
 <UiPanel v-if="report" class="print-report" :title="report.type" :subtitle="demo.business.business.name+' · '+dateLabel(report.from)+' – '+dateLabel(report.to)+' · Asia/Dhaka'"><template #actions><span class="badge tone-demo">Demo mode</span></template>
  <div class="form-actions no-print"><button type="button" class="button button-outline" @click="download"><Download :size="15"/> Export report CSV</button><button type="button" class="button button-outline" @click="print"><Printer :size="15"/> Print or save as PDF</button></div><div class="table-scroll spaced"><table class="simple-table"><thead><tr><th>Metric or record</th><th>Value</th><th>Detail</th></tr></thead><tbody><tr v-for="(row,i) in rows" :key="i"><td v-for="(cell,j) in row" :key="j">{{cell}}</td></tr></tbody></table></div><p v-if="!rows.length" class="empty">No matching records in this date range.</p><p class="muted spaced">Prepared from synthetic IMU demo data. Report templates recalculate from the current browser records.</p>
 </UiPanel>
</template>
