import { LayoutDashboard, ShoppingCart, Boxes, PackageCheck, Truck, ChartNoAxesCombined, ChartSpline, Wallet, MapPin, Trash2, Leaf, Sparkles, SlidersHorizontal, ListChecks, UsersRound, HandHeart, Files, Plug, Settings, Bell, CreditCard } from 'lucide-react';
export const groups = [
 {label:'WORKSPACE',nodes:[{slug:'',name:'Command Center',bn:'কমান্ড সেন্টার',icon:LayoutDashboard}]},
 {label:'OPERATIONS',nodes:[{slug:'sales',name:'Sales & POS',bn:'বিক্রয় ও পিওএস',icon:ShoppingCart},{slug:'inventory',name:'Inventory',bn:'মজুত',icon:Boxes},{slug:'purchases',name:'Purchases',bn:'ক্রয়',icon:PackageCheck},{slug:'suppliers',name:'Suppliers',bn:'সরবরাহকারী',icon:Truck}]},
 {label:'INTELLIGENCE',nodes:[{slug:'analytics',name:'Analytics',bn:'বিশ্লেষণ',icon:ChartNoAxesCombined},{slug:'forecasting',name:'Demand Forecasting',bn:'চাহিদার পূর্বাভাস',icon:ChartSpline},{slug:'finance',name:'Finance',bn:'অর্থ',icon:Wallet},{slug:'location',name:'Location Intelligence',bn:'এলাকার তথ্য',icon:MapPin}]},
 {label:'SUSTAINABILITY',nodes:[{slug:'waste',name:'Waste Management',bn:'বর্জ্য ব্যবস্থাপনা',icon:Trash2},{slug:'sustainability',name:'Carbon & Impact',bn:'কার্বন ও প্রভাব',icon:Leaf}]},
 {label:'AI WORKSPACE',nodes:[{slug:'advisor',name:'AI Advisor',bn:'এআই পরামর্শদাতা',icon:Sparkles},{slug:'simulator',name:'What-If Simulator',bn:'পরিস্থিতি সিমুলেটর',icon:SlidersHorizontal},{slug:'recommendations',name:'Recommendations',bn:'সুপারিশ',icon:ListChecks}]},
 {label:'ECOSYSTEM',nodes:[{slug:'community',name:'Community Intelligence',bn:'কমিউনিটির তথ্য',icon:UsersRound},{slug:'surplus',name:'Surplus Exchange',bn:'উদ্বৃত্ত বিনিময়',icon:HandHeart}]},
 {label:'MANAGEMENT',nodes:[{slug:'reports',name:'Reports',bn:'প্রতিবেদন',icon:Files},{slug:'integrations',name:'Integrations',bn:'ইন্টিগ্রেশন',icon:Plug},{slug:'settings',name:'Settings',bn:'সেটিংস',icon:Settings}]}
];
export const pages = [...groups.flatMap(g=>g.nodes),{slug:'notifications',name:'Notifications',bn:'বিজ্ঞপ্তি',icon:Bell},{slug:'billing',name:'Subscription',bn:'সাবস্ক্রিপশন',icon:CreditCard}];
export const route = (slug:string) => '/dashboard'+(slug?'/'+slug:'');
export function findPage(slug:string){return pages.find(p=>p.slug===slug)??pages[0];}
