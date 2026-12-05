import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { pages } from '@/lib/navigation';
import { AdvisorPage } from '@/features/advisor';
import { Analytics } from '@/features/analytics';
import { Community, Location, Surplus } from '@/features/ecosystem';
import { Finance } from '@/features/finance';
import { Forecasting } from '@/features/forecasting';
import { Sustainability, Waste } from '@/features/impact';
import { Inventory } from '@/features/inventory';
import { Billing, Integrations, Notifications, Settings } from '@/features/management';
import { Purchases, Suppliers } from '@/features/procurement';
import { Recommendations } from '@/features/recommendations';
import { Reports } from '@/features/reports';
import { Sales } from '@/features/sales';
import { Simulator } from '@/features/simulator';

const workspaces={sales:Sales,inventory:Inventory,purchases:Purchases,suppliers:Suppliers,analytics:Analytics,forecasting:Forecasting,finance:Finance,location:Location,waste:Waste,sustainability:Sustainability,advisor:AdvisorPage,simulator:Simulator,recommendations:Recommendations,community:Community,surplus:Surplus,reports:Reports,integrations:Integrations,settings:Settings,notifications:Notifications,billing:Billing};
export const dynamicParams=false;
export function generateStaticParams(){return Object.keys(workspaces).map(workspace=>({workspace}));}
export async function generateMetadata({params}:{params:Promise<{workspace:string}>}){
 const {workspace}=await params;
 return {title:pages.find(p=>p.slug===workspace)?.name??'Workspace'};
}
export default async function WorkspacePage({params}:{params:Promise<{workspace:string}>}){
 const {workspace}=await params;
 if (!Object.hasOwn(workspaces,workspace))notFound();
 const Workspace=workspaces[workspace as keyof typeof workspaces];
 return <Suspense fallback={<div className="skeleton" role="status" aria-label="Loading workspace"/>}><Workspace/></Suspense>;
}
