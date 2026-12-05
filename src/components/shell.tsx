'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Bell, CalendarDays, ChevronDown, ChevronsUpDown, ChevronRight, CircleHelp, Globe2, Menu, Moon, PanelLeftClose, PanelLeftOpen, Search, Sparkles, Store, Sun, ArrowUpRight, Command } from 'lucide-react';
import { groups, pages, findPage, route } from '@/lib/navigation';
import { dateLabel } from '@/lib/format';
import { useBusiness, useClient, useImu } from '@/lib/store';
import { AdvisorChat } from '@/features/advisor';
import { Brand, Button, Demo, Field, Overlay, Tip } from './shared';

export function LanguageMenu(){
 const lang=useImu(s=>s.preferences.language),set=useImu(s=>s.setPreferences);
 return <details className="menu"><summary className="top-icon" aria-label="Language"><Globe2 size={17}/></summary><div className="menu-pop"><b>Language</b><button onClick={()=>set({language:'en'})}>English {lang==='en'&&'✓'}</button><button onClick={()=>set({language:'bn'})}>বাংলা {lang==='bn'&&'✓'}</button></div></details>;
}
function ThemeMenu(){
 const {resolvedTheme,theme,setTheme}=useTheme();
 const ready=useClient();
 return <details className="menu"><summary className="top-icon" aria-label="Theme">{ready&&resolvedTheme==='dark'?<Moon size={17}/>:<Sun size={17}/>}</summary><div className="menu-pop"><b>Appearance</b>{['Light','Dark','System'].map(v=><button key={v} onClick={()=>setTheme(v.toLowerCase())}>{v} {ready&&theme===v.toLowerCase()&&'✓'}</button>)}</div></details>;
}
function Sidebar({slug,mobile=false,onNavigate}:{slug:string;mobile?:boolean;onNavigate?:()=>void}){
 const collapsed=useImu(s=>s.collapsed)&&!mobile,toggle=useImu(s=>s.toggleSidebar);
 const data=useBusiness(),business=data.business;
 const lang=useImu(s=>s.preferences.language);
 return <aside className={'sidebar '+(collapsed?'collapsed':'')}>
 <div className="sidebar-top"><Brand compact={collapsed}/>{!mobile&&<Tip label={collapsed?'Expand sidebar':'Collapse sidebar'}><Button size="icon" variant="ghost" aria-label={collapsed?'Expand sidebar':'Collapse sidebar'} onClick={toggle}>{collapsed?<PanelLeftOpen size={17}/>:<PanelLeftClose size={17}/>}</Button></Tip>}</div>
 <div className="sidebar-context"><span className="business-icon"><Store size={16}/></span>{!collapsed&&<div><strong>{business.name}</strong><small>{lang==='bn'?'ব্যবসার কর্মক্ষেত্র':'Business workspace'}</small></div>}</div>
 <nav className="side-nav" aria-label="Workspace navigation">{groups.map(g=><div className="nav-group" key={g.label}>{!collapsed&&<div className="nav-label">{g.label}</div>}{g.nodes.map(({slug:key,name,bn,icon:Icon})=>{
 const label=lang==='bn'?bn:name;
 const link=<Link key={key} href={route(key)} className={'nav-link '+(slug===key?'selected':'')} aria-current={slug===key?'page':undefined} aria-label={label} onClick={onNavigate}><Icon size={17} strokeWidth={1.8}/>{!collapsed&&<span>{label}</span>}{!collapsed&&slug===key&&<span className="nav-dot"/>}</Link>;
 return collapsed?<Tip key={key} label={label}>{link}</Tip>:link;
 })}</div>)}</nav>
 <div className="side-bottom"><Link href="/dashboard/settings" className="nav-link" aria-label="Help and settings" onClick={onNavigate}><CircleHelp size={17}/>{!collapsed&&'Help & settings'}</Link><Link href="/dashboard/billing" className="sidebar-user" aria-label="View subscription" onClick={onNavigate}><span className="avatar">{business.owner.split(' ').map(n=>n[0]).slice(0,2).join('')}</span>{!collapsed&&<><div><strong>{business.owner}</strong><small>{data.plan} · demo plan</small></div><ChevronsUpDown size={14}/></>}</Link></div>
 </aside>;
}
function RangeMenu(){
 const from=useImu(s=>s.from),to=useImu(s=>s.to),days=useImu(s=>s.days),setRange=useImu(s=>s.setRange),lang=useImu(s=>s.preferences.language);
 return <details className="menu range-menu"><summary className="top-control" aria-label="Date range"><CalendarDays size={16}/><span>{dateLabel(from,lang)} – {dateLabel(to,lang)}</span><ChevronDown size={13}/></summary><div className="menu-pop date-pop"><b>Date range · Asia/Dhaka</b>{[7,14,30,90].map(d=><button key={d} onClick={()=>setRange(d)}>Last {d} days {days===d&&'✓'}</button>)}<form onSubmit={e=>{e.preventDefault();const form=new FormData(e.currentTarget);const start=String(form.get('from')),end=String(form.get('to'));if(start<=end)setRange(0,start,end);else {const input=e.currentTarget.querySelector('input');input?.setCustomValidity('Start must be on or before the end date.');input?.reportValidity();}}}><Field label="From"><input name="from" type="date" defaultValue={from} required onChange={e=>e.target.setCustomValidity('')}/></Field><Field label="Through"><input name="to" type="date" defaultValue={to} required/></Field><Button type="submit" size="small">Apply dates</Button></form></div></details>;
}
function BusinessMenu(){
 const data=useImu(s=>s.data),current=useImu(s=>s.active),select=useImu(s=>s.select),branch=useImu(s=>s.branch),setBranch=useImu(s=>s.setBranch);
 return <details className="menu business-menu"><summary className="top-control" aria-label="Switch business or branch"><Store size={16}/><span>{branch}</span><ChevronDown size={13}/></summary><div className="menu-pop"><b>Demo businesses</b>{Object.values(data).map(d=><button key={d.business.id} onClick={()=>select(d.business.id)}>{d.business.name} {d.business.id===current&&'✓'}</button>)}<b>Branch view · shared demo records</b>{['Main branch','All branches'].map(b=><button key={b} onClick={()=>setBranch(b)}>{b} {branch===b&&'✓'}</button>)}</div></details>;
}
export function Shell({children}:{children:ReactNode}){
 const pathname=usePathname(),router=useRouter();
 const slug=pathname.split('/')[2]??'';
 const page=findPage(slug);
 const data=useBusiness(),lang=useImu(s=>s.preferences.language),collapsed=useImu(s=>s.collapsed);
 const [search,setSearch]=useState(false),[query,setQuery]=useState(''),[cursor,setCursor]=useState(0),[ask,setAsk]=useState(false),[mobile,setMobile]=useState(false);
 const business=data.business,title=lang==='bn'?page.bn:page.name;
 const unread=data.notifications.filter(n=>!n.read).length;
 useEffect(()=>{
  const handle=(e:KeyboardEvent)=>{ if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();setSearch(s=>!s);} };
  const askImu=()=>setAsk(true);
  window.addEventListener('keydown',handle);window.addEventListener('imu:ask',askImu);
  return()=>{window.removeEventListener('keydown',handle);window.removeEventListener('imu:ask',askImu);};
 },[]);
 const results=useMemo(()=>{
   const clean=query.toLowerCase().trim();
   const list=[...pages.map(p=>({name:lang==='bn'?p.bn:p.name,type:'Workspace',href:route(p.slug),key:'p'+p.slug})),
    ...data.products.filter(p=>!p.archived).map(p=>({name:p.name+' · '+p.sku,type:'Product',href:route('inventory')+'?item='+p.id,key:p.id})),
    ...data.recommendations.map(r=>({name:r.title,type:'Recommendation',href:route('recommendations')+'?item='+r.id,key:r.id})),
    ...data.reports.map(r=>({name:r.type+' · '+r.date,type:'Report',href:route('reports')+'?item='+r.id,key:r.id}))];
   if(clean)list.push(...data.transactions.filter(t=>t.id.toLowerCase().includes(clean)).slice(-12).reverse().map(t=>({name:t.id+' · '+t.method,type:'Transaction',href:route('sales')+'?item='+t.id,key:t.id})));
   return list.filter(r=>!clean||(r.name+' '+r.type).toLowerCase().includes(clean)).slice(0,11);
 },[query,data,lang]);
 function go(href:string){setSearch(false);setQuery('');setCursor(0);router.push(href);}
 return <div className={'shell '+(collapsed?'rail':'')}><a className="skip-link" href="#main-content">Skip to content</a><div className="desktop-sidebar"><Sidebar slug={slug}/></div>
 <div className="main-shell"><header className="topbar">
 <Button className="mobile-toggle" size="icon" variant="ghost" aria-label="Open workspace menu" onClick={()=>setMobile(true)}><Menu size={20}/></Button>
 <div className="breadcrumbs"><Link href="/dashboard">Workspace</Link><ChevronRight size={13}/><strong>{title}</strong></div>
 <button type="button" className="global-search" onClick={()=>setSearch(true)} aria-label="Global search"><Search size={16}/><span>{lang==='bn'?'খুঁজুন…':'Search anything…'}</span><kbd><Command size={11}/> K</kbd></button>
 <div className="top-actions"><BusinessMenu/><RangeMenu/><Button size="small" className="top-ask" onClick={()=>setAsk(true)}><Sparkles size={15}/><span>{lang==='bn'?'আইএমইউকে জিজ্ঞাসা করুন':'Ask IMU'}</span></Button><Tip label="Notifications"><Link href="/dashboard/notifications" className="top-icon notice-icon" aria-label={`Notifications, ${unread} unread`}><Bell size={18}/>{unread>0&&<i/>}</Link></Tip><ThemeMenu/><LanguageMenu/><details className="menu profile-menu"><summary className="avatar" aria-label="User menu">{business.owner.split(' ').map(n=>n[0]).slice(0,2).join('')}</summary><div className="menu-pop"><b>{business.owner}</b><Link href="/dashboard/settings">Profile settings</Link><Link href="/dashboard/billing">Subscription</Link><Link href="/login">Leave demo</Link></div></details></div></header>
 <main className="main-content" id="main-content" key={slug}>{children}</main><footer className="workspace-footer"><span>IMU · Smart Business. Less Waste. Lower Emissions.</span><Demo/></footer></div>
 <Overlay open={mobile} onOpenChange={setMobile} title="Workspace navigation" description="Browse IMU workspaces" drawer><Sidebar mobile slug={slug} onNavigate={()=>setMobile(false)}/></Overlay>
 <Overlay open={ask} onOpenChange={setAsk} title="Ask IMU" description={`Using ${title} context · ${business.name}`} drawer><AdvisorChat context={slug} compact key={data.business.id}/></Overlay>
 <Overlay open={search} onOpenChange={setSearch} title="Global search" description="Jump to a workspace or find a product, transaction, report or recommendation."><div className="command-box" onKeyDown={e=>{if(e.key==='ArrowDown'){e.preventDefault();setCursor(i=>Math.max(0,Math.min(results.length-1,i+1)));}if(e.key==='ArrowUp'){e.preventDefault();setCursor(i=>Math.max(0,i-1));}if(e.key==='Enter'&&results[cursor]&&e.target instanceof HTMLInputElement){e.preventDefault();go(results[cursor].href);}}}><label className="search-input"><Search size={19}/><input autoFocus aria-label="Search workspaces and records" placeholder="Type to search…" value={query} onChange={e=>{setQuery(e.target.value);setCursor(0);}}/></label><div className="command-results">{results.map((r,i)=><button key={r.key} className={cursor===i?'highlighted':''} onClick={()=>go(r.href)}><span>{r.name}<small>{r.type}</small></span><ArrowUpRight size={15}/></button>)}{!results.length&&<p>No results.</p>}</div></div></Overlay>
 </div>;
}
