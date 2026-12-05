'use client';
import { useState, type FormEvent } from 'react';
import { useSearchParams } from 'next/navigation';
import { Download, FileText, Plus, Printer } from 'lucide-react';
import { toast } from 'sonner';
import { Badge, Button, Demo, Empty, Field, PageHeader, Panel, Select } from '@/components/shared';
import { accuracy, carbon, finance, forecast, stock } from '@/lib/calculations';
import { dateLabel, DEMO_DATE, downloadCsv, money, number, pct } from '@/lib/format';
import { id } from '@/lib/services';
import { useBusiness, useImu } from '@/lib/store';
import type { BusinessData, Report } from '@/lib/types';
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
export function Reports(){
 const data=useBusiness(),update=useImu(s=>s.update),from=useImu(s=>s.from),to=useImu(s=>s.to),params=useSearchParams();
 const [type,setType]=useState(templates[0]),[selected,setSelected]=useState<string|null>(()=>params.get('item'));
 const report=data.reports.find(r=>r.id===selected);
 const rows=report?reportRows(data,report):[];
 function generate(e:FormEvent<HTMLFormElement>){e.preventDefault();const f=new FormData(e.currentTarget),start=String(f.get('from')),end=String(f.get('to'));if(start>end){toast.error('The start date must precede the end date.');return;}const entry={id:id('REP'),type,from:start,to:end,date:DEMO_DATE};update(d=>({...d,reports:[entry,...d.reports]}));setSelected(entry.id);toast.success('Report generated');}
 return <><PageHeader title="Reports" subtitle="Prepare printable summaries and export tables from the shared demo records."/><div className="grid dashboard-feature"><Panel className="no-print" title="Generate a report" subtitle="Choose a template and timeframe" actions={<FileText size={17}/>}><form className="form-grid" onSubmit={generate}><div className="full"><Field label="Report template"><Select label="Report template" value={type} onChange={setType} items={templates.map(t=>({value:t,label:t}))}/></Field></div><Field label="Report start date"><input name="from" type="date" defaultValue={from} required/></Field><Field label="Report end date"><input name="to" type="date" defaultValue={to} required/></Field><Button type="submit"><Plus size={15}/> Generate report</Button></form></Panel><Panel className="no-print" title="Report history" subtitle="Generated in this browser">{data.reports.slice(0,8).map(r=><button className="rank-row row-button" key={r.id} onClick={()=>setSelected(r.id)}><div><strong>{r.type}</strong><small>{dateLabel(r.from)} – {dateLabel(r.to)}</small></div><Badge tone={r.id===selected?'green':'neutral'}>{r.id===selected?'Selected':'Open'}</Badge></button>)}{!data.reports.length&&<Empty>Generate your first report to see it here.</Empty>}</Panel></div>
 {report&&<Panel className="print-report" title={report.type} subtitle={data.business.name+' · '+dateLabel(report.from)+' – '+dateLabel(report.to)+' · Asia/Dhaka'} actions={<Demo/>}><div className="form-actions no-print"><Button variant="outline" onClick={()=>downloadCsv(report.type.toLowerCase().replaceAll(' ','-'),['Metric or record','Value','Detail'],rows)}><Download size={15}/> Export report CSV</Button><Button variant="outline" onClick={()=>window.print()}><Printer size={15}/> Print or save as PDF</Button></div><div className="table-scroll spaced"><table className="simple-table"><thead><tr><th>Metric or record</th><th>Value</th><th>Detail</th></tr></thead><tbody>{rows.map((r,i)=><tr key={i}>{r.map((cell,j)=><td key={j}>{cell}</td>)}</tr>)}</tbody></table></div>{!rows.length&&<Empty>No matching records in this date range.</Empty>}<p className="muted spaced">Prepared from synthetic IMU demo data. Generated report history stores the template and dates, and opening a report recalculates its values from current records.</p></Panel>}
 </>;
}
