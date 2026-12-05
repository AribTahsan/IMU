import { createRouter, createWebHistory } from 'vue-router';
import type { RouteRecordRaw } from 'vue-router';
const sales = () => import('./views/Sales.vue');
const stock = () => import('./views/Stock.vue');
const procurement = () => import('./views/Procurement.vue');
const analysis = () => import('./views/Analysis.vue');
const impact = () => import('./views/Impact.vue');
const advisor = () => import('./views/Advisor.vue');
const management = () => import('./views/Management.vue');
const ecosystem = () => import('./views/Ecosystem.vue');
const auth = () => import('./views/Auth.vue');
const workspaces: RouteRecordRaw[] = [
 {path:'',component:()=>import('./views/Dashboard.vue')},
 {path:'sales',component:sales},{path:'inventory',component:stock},
 {path:'purchases',component:procurement,props:{mode:'purchases'}},{path:'suppliers',component:procurement,props:{mode:'suppliers'}},
 {path:'analytics',component:analysis,props:{mode:'analytics'}},{path:'finance',component:analysis,props:{mode:'finance'}},
 {path:'forecasting',component:()=>import('./views/Forecasting.vue')},{path:'simulator',component:()=>import('./views/Simulator.vue')},
 {path:'waste',component:impact,props:{mode:'waste'}},{path:'sustainability',component:impact,props:{mode:'sustainability'}},
 {path:'advisor',component:advisor,props:{mode:'advisor'}},{path:'recommendations',component:advisor,props:{mode:'recommendations'}},
 {path:'reports',component:()=>import('./views/Reports.vue')},
 ...(['location','community','surplus'] as const).map(mode=>({path:mode,component:ecosystem,props:{mode}})),
 ...(['notifications','integrations','settings','billing'] as const).map(mode=>({path:mode,component:management,props:{mode}})),
];
export const router=createRouter({
 history:createWebHistory(import.meta.env.BASE_URL),
 routes:[
  {path:'/',component:()=>import('./views/Home.vue')},
  ...(['login','register','forgot-password'] as const).map(mode=>({path:'/'+mode,component:auth,props:{mode}})),
  {path:'/onboarding',component:()=>import('./views/Onboarding.vue')},
  {path:'/admin',component:()=>import('./views/Admin.vue')},
  {path:'/dashboard',component:()=>import('./components/WorkspaceShell.vue'),children:workspaces},
  {path:'/:pathMatch(.*)*',component:()=>import('./views/NotFound.vue')},
 ],
 scrollBehavior(to,from,saved){if(saved)return saved;if(to.hash)return {el:to.hash};if(to.path!==from.path)return {top:0};}
});
