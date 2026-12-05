'use client';
import Image from 'next/image';
import Link from 'next/link';
import * as Dialog from '@radix-ui/react-dialog';
import * as Tooltip from '@radix-ui/react-tooltip';
import { X, ArrowUpRight, Info, FlaskConical, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from './ui/button';
export { Button };

export function Brand({compact=false}:{compact?:boolean}) {
 return <Link href="/" className="brand" aria-label="IMU home"><Image src="/imu.svg" width={34} height={34} alt="" priority/>{!compact&&<b>imu<span>.</span></b>}</Link>;
}
export function Badge({children,tone='neutral'}:{children:ReactNode;tone?:string}) {
 return <span className={'badge tone-'+tone}>{children}</span>;
}
export function Demo({children='Demo mode'}:{children?:ReactNode}) {
 return <Badge tone="demo"><FlaskConical size={12}/>{children}</Badge>;
}
export function Tip({label,children}:{label:string;children:ReactNode}){
 return <Tooltip.Root delayDuration={250}><Tooltip.Trigger asChild>{children}</Tooltip.Trigger><Tooltip.Portal><Tooltip.Content sideOffset={7} className="tooltip">{label}<Tooltip.Arrow/></Tooltip.Content></Tooltip.Portal></Tooltip.Root>;
}
export function InfoTip({text}:{text:string}) {return <Tip label={text}><button type="button" className="inline-icon" aria-label={text}><Info size={14}/></button></Tip>;}
export function Overlay({title,description,open,onOpenChange,children,drawer=false}:{title:string;description:string;open:boolean;onOpenChange:(open:boolean)=>void;children:ReactNode;drawer?:boolean}) {
 return <Dialog.Root open={open} onOpenChange={onOpenChange}><Dialog.Portal><Dialog.Overlay className="overlay"/><Dialog.Content className={drawer?'dialog drawer':'dialog'}><div className="dialog-head"><Dialog.Title>{title}</Dialog.Title><Dialog.Close asChild><Button size="icon" variant="ghost" aria-label="Close"><X size={19}/></Button></Dialog.Close></div><Dialog.Description className="dialog-description">{description}</Dialog.Description>{children}</Dialog.Content></Dialog.Portal></Dialog.Root>;
}
export function PageHeader({title,subtitle,kicker,children}:{title:string;subtitle:string;kicker?:ReactNode;children?:ReactNode}) {
 return <header className="page-heading"><div>{kicker&&<div className="page-kicker">{kicker}</div>}<h1>{title}</h1><p>{subtitle}</p></div>{children&&<div className="page-actions">{children}</div>}</header>;
}
export function Panel({title,subtitle,actions,children,className=''}:{title?:string;subtitle?:string;actions?:ReactNode;children:ReactNode;className?:string}) {
 return <section className={'panel '+className}>{(title||actions)&&<div className="panel-head"><div>{title&&<h2>{title}</h2>}{subtitle&&<p>{subtitle}</p>}</div>{actions}</div>}{children}</section>;
}
export function Stat({label,value,icon:Icon,tone='green',note,tip,href,children}:{label:string;value:string;icon?:LucideIcon;tone?:string;note?:ReactNode;tip?:string;href?:string;children?:ReactNode}) {
 return <article className="stat"><div className="stat-top">{Icon&&<span className={'tile tone-'+tone}><Icon size={17}/></span>}<div className="stat-tools">{tip&&<InfoTip text={tip}/>} {href&&<Link className="inline-icon" href={href} aria-label={'View '+label}><ArrowUpRight size={15}/></Link>}</div></div><div className="stat-label">{label}</div><div className="stat-value">{value}</div>{note&&<div className="stat-note">{note}</div>}{children}</article>;
}
export function Empty({children='No records match these filters.'}:{children?:ReactNode}) { return <div className="empty">{children}</div>; }
export function Field({label,children,error}:{label:string;children:ReactNode;error?:string}){return <label className="field"><span>{label}</span>{children}{error&&<small role="alert">{error}</small>}</label>;}
export function Select({label,value,items,onChange}:{label:string;value:string;items:{value:string;label:string}[];onChange:(value:string)=>void}){return <select aria-label={label} value={value} onChange={e=>onChange(e.target.value)}>{items.map(item=><option value={item.value} key={item.value}>{item.label}</option>)}</select>;}
export function LinkArrow({href,children}:{href:string;children:ReactNode}) {return <Link className="text-link" href={href}>{children}<ArrowUpRight size={14}/></Link>;}
export function Tabs({items,value,onChange}:{items:string[];value:string;onChange:(v:string)=>void}) {return <div className="tabs" aria-label="Views">{items.map(item=><button type="button" key={item} aria-pressed={value===item} onClick={()=>onChange(item)}>{item}</button>)}</div>;}
export function CsvPreview({label='Preview CSV'}:{label?:string}) {
 return <label className="button button-outline csv-button">{label}<input type="file" aria-label={label} accept=".csv,text/csv" onChange={async e=>{const f=e.target.files?.[0];const target=e.target.parentElement?.nextElementSibling;if(f&&target){const lines=(await f.slice(0,15000).text()).split(/\r?\n/).filter(Boolean);target.textContent=lines.slice(0,6).join('\n');target.removeAttribute('hidden');}}}/></label>;
}
