<script setup lang="ts">
import { computed, ref } from 'vue';
import { ArrowDown, ArrowRight, ArrowUpRight, BarChart3, CalendarDays, ChartSpline, ChevronRight, CircleDollarSign, Coffee, FlaskConical, Leaf, PackageCheck, ShoppingBasket, Sparkles, Store, Utensils, Wheat } from '@lucide/vue';
import ImuBrand from '@/components/ImuBrand.vue';
import UiPanel from '@/components/UiPanel.vue';
import PerformancePanel from '@/components/PerformancePanel.vue';
import IntelligenceBrief from '@/components/IntelligenceBrief.vue';
import { simulate } from '@/lib/calculations';
import { money, number } from '@/lib/format';
import { plans } from '@/lib/plans';
const links=[['Product','product'],['Solutions','solutions'],['How it works','how'],['Sustainability','sustainability'],['Pricing','pricing']];
const features=[
 {icon:ChartSpline,name:'Demand forecasting',detail:'Plan your next shift with estimated demand, local signals and prediction ranges.',href:'forecasting',tone:'purple'},
 {icon:CircleDollarSign,name:'Financial intelligence',detail:'See what you earn, what you spend, and the true cost of discarded stock.',href:'finance',tone:'green'},
 {icon:PackageCheck,name:'Inventory & waste',detail:'Track the stock you can sell, prioritize use-by dates and record waste as it happens.',href:'inventory',tone:'orange'},
 {icon:Leaf,name:'Carbon & impact',detail:'Turn recorded electricity, water, transport and food waste into transparent emissions estimates.',href:'sustainability',tone:'green'},
 {icon:Sparkles,name:'AI Business Advisor',detail:'Ask a business question and get a simulated answer grounded in the sample records.',href:'advisor',tone:'purple'},
 {icon:BarChart3,name:'Business analytics',detail:'Find the products, hours and order patterns driving your sales.',href:'analytics',tone:'blue'},
];
const flow=[
 {icon:PackageCheck,title:'Bring your records together',detail:'Start with sales, stock, purchases, expenses, and waste. Load the sample bakery or explore a different demo business.'},
 {icon:CalendarDays,title:'Add local context',detail:'Explore how sample weather, school schedules, neighborhood events, Ramadan and Eid may affect demand.'},
 {icon:Sparkles,title:'Decide what to do next',detail:'Review possible actions, compare scenarios or ask IMU to explain the figures behind a recommendation.'},
];
const businessTypes=[{icon:Wheat,name:'Bakeries'},{icon:ShoppingBasket,name:'Grocers'},{icon:Utensils,name:'Restaurants'},{icon:Coffee,name:'Cafés'},{icon:Store,name:'Food carts'}];
const solutions=[['Bakeries','Plan production by shift and route your earliest-expiring batches to the counter.'],['Grocers','Track fresh stock, keep purchase orders visible and review seasonal demand.'],['Restaurants and cafés','See which menu items protect margin and spot changing lunch or evening patterns.'],['Food carts and vendors','Compare preparation quantities with expected demand and reduced closing waste.']];
const roadmap=[['Try now','Business analytics, simulated forecasting and advisory, POS, inventory, and scenario planning.'],['Integration roadmap','Live POS and accounting connections, production identity and more configurable reporting.'],['Ecosystem preview','Regional demand benchmarks and surplus exchange for eligible food.']];
const questions=[
 ['What is IMU?','IMU brings finance, operations and sustainability into one workspace for small food and retail businesses. You can explore the demo with seeded businesses in Dhaka.'],
 ['Do I need an account to try it?','The live demo opens directly. Simulated sign-in and onboarding are available if you want to preview those flows.'],
 ['Where does the demo data come from?','IMU uses fictional sales, inventory, costs and local context. Forecasts, advisor responses and environmental factors are illustrative.'],
 ['Can IMU connect to my existing system?','The integrations catalog includes file previews and simulated connections. Live connectors are on the product roadmap.'],
 ['How much does IMU cost?','You can compare planned capabilities for Basic, Professional and Business. Pricing has yet to be announced.'],
];
const units=ref(120),model=computed(()=>simulate({produced:units.value,purchased:0,price:115,cost:47,discount:0,hours:8,demand:105,energy:14,wasteRate:38},.065));
</script>
<template>
 <div class="public-shell marketing">
 <header class="public-nav marketing-nav"><ImuBrand/><nav aria-label="Product navigation"><a v-for="[label,section] in links" :key="section" :href="'#'+section">{{label}}</a></nav><div class="form-actions"><RouterLink class="sign-in-link" to="/login">Sign in</RouterLink><RouterLink class="button button-primary" to="/dashboard">Launch demo <ArrowUpRight :size="15"/></RouterLink></div><details class="menu mobile-public-nav"><summary aria-label="Open product navigation"><ChevronRight :size="21"/></summary><div class="menu-pop"><a v-for="[label,section] in links" :key="section" :href="'#'+section">{{label}}</a><RouterLink to="/login">Sign in</RouterLink></div></details></header>
 <main>
  <section class="hero"><div class="hero-grid"/><div class="hero-rings"><i v-for="n in 5" :key="n"/></div><div class="hero-wrap">
   <div class="hero-copy"><div class="landing-pill"><span/> INTELLIGENCE FOR SMALL BUSINESS</div><h1>Run smarter.<br>Waste less.<br><em>Grow more.</em></h1><p>Bring sales, inventory and sustainability together. See what drives profit today and what to prepare for tomorrow.</p><div class="hero-actions"><RouterLink to="/dashboard" class="button button-primary hero-primary">Explore live demo <ArrowUpRight :size="18"/></RouterLink><a href="#how" class="hero-secondary">See how it works <ArrowDown :size="15"/></a></div><div class="hero-foot"><span/> Interactive sample business in Dhaka, Bangladesh</div></div>
   <div class="preview-shell" aria-label="Interactive IMU product demo preview"><div class="preview-chrome"><div class="preview-address"><span class="preview-mark"><Store :size="15"/></span><div><strong>Green Crust Bakery</strong><small>Business Command Center</small></div></div><span class="badge tone-demo"><FlaskConical :size="12"/> Demo data</span></div><div class="preview-content"><PerformancePanel preview/><IntelligenceBrief preview/></div></div>
  </div></section>
  <div class="business-strip"><div><span>DESIGNED FOR</span><b v-for="type in businessTypes" :key="type.name"><component :is="type.icon" :size="16"/> {{type.name}}</b></div></div>
  <section id="how" class="marketing-section"><div class="section-intro"><span class="eyebrow">HOW IT WORKS</span><h2>Every unsold unit affects your margin.</h2><p>Making too much ties up cash. Making too little costs sales. IMU brings the numbers you already track together with local conditions that can shift demand.</p></div><div class="grid three-cols flow-grid"><article v-for="entry in flow" :key="entry.title" class="flow-card"><span class="tile tone-green"><component :is="entry.icon" :size="19"/></span><h3>{{entry.title}}</h3><p>{{entry.detail}}</p></article></div></section>
  <section id="product" class="marketing-section product-section"><div class="section-intro"><span class="eyebrow">PRODUCT</span><h2>Make decisions with one set of numbers.</h2><p>Sales change stock, inventory losses affect profit, and recorded waste contributes to your environmental estimates.</p></div><div class="grid three-cols"><RouterLink v-for="f in features" :key="f.name" :to="'/dashboard/'+f.href" class="product-link-card"><span class="tile" :class="'tone-'+f.tone"><component :is="f.icon" :size="20"/></span><ArrowUpRight :size="16" class="product-link-arrow"/><h3>{{f.name}}</h3><p>{{f.detail}}</p></RouterLink></div></section>
  <section id="sustainability" class="marketing-section comparison-section"><div class="section-intro"><span class="eyebrow">SUSTAINABILITY &amp; PROFITABILITY</span><h2>Protect your margin by preventing waste.</h2><p>Try a smaller production run. See how it changes expected sales, unsold units and estimated discarded weight before you commit.</p><RouterLink class="button button-primary" to="/dashboard/simulator">Open the What-If Simulator <ArrowUpRight :size="16"/></RouterLink></div>
   <UiPanel class="sim-preview" title="Test a production decision" subtitle="Butter croissant · illustrative one-day scenario"><label class="field">Units prepared · {{units}}<input v-model.number="units" type="range" min="60" max="190"></label><div class="evidence"><div><small>Expected sales</small><b>{{money(model.revenue)}}</b></div><div><small>Unsold units</small><b>{{model.unsold}}</b></div><div><small>Estimated discards</small><b>{{number(model.waste,1)}} kg</b></div></div></UiPanel>
  </section>
  <section id="solutions" class="marketing-section"><div class="section-intro"><span class="eyebrow">SOLUTIONS</span><h2>Built around how small businesses trade.</h2></div><div class="grid two-cols"><article v-for="[title,detail] in solutions" :key="title" class="flow-card"><h3>{{title}}</h3><p>{{detail}}</p></article></div></section>
  <section class="marketing-section roadmap-section"><div class="section-intro"><span class="eyebrow">PRODUCT ROADMAP</span><h2>Explore the demo and see what’s next.</h2></div><div class="grid three-cols"><article v-for="[title,detail] in roadmap" :key="title" class="flow-card"><h3>{{title}}</h3><p>{{detail}}</p></article></div></section>
  <section id="pricing" class="marketing-section"><div class="section-intro"><span class="eyebrow">PRICING</span><h2>Choose how you want to work.</h2><p>Compare planned features. Pricing is to be announced.</p></div><div class="grid three-cols pricing-grid"><article v-for="plan in plans" :key="plan.name" class="flow-card"><h3>{{plan.name}}</h3><p>{{plan.summary}}</p><ul class="feature-list"><li v-for="f in plan.features" :key="f">{{f}}</li></ul><RouterLink to="/dashboard/billing" class="button" :class="plan.name==='Professional'?'button-primary':'button-outline'">Preview {{plan.name}} <ArrowUpRight :size="14"/></RouterLink></article></div></section>
  <section class="marketing-section faq-section"><div class="section-intro"><span class="eyebrow">FAQ</span><h2>Frequently asked questions</h2></div><div><details v-for="[title,answer] in questions" :key="title"><summary>{{title}}<ChevronRight :size="16"/></summary><p>{{answer}}</p></details></div></section>
  <section class="marketing-section closing-cta"><div class="section-intro"><h2>See your business from sales to stock.</h2><p>Open the demo to explore Green Crust Bakery’s performance and try a decision.</p></div><RouterLink class="button button-primary hero-primary" to="/dashboard">Launch live demo <ArrowRight :size="17"/></RouterLink></section>
 </main>
 <footer class="marketing-footer"><div><ImuBrand/><p>Smart Business. Less Waste. Lower Emissions.</p></div><div><a href="#product">Product</a><a href="#solutions">Solutions</a><a href="#pricing">Pricing</a><RouterLink to="/login">Sign in</RouterLink></div><small>IMU · Bangladesh-first business intelligence</small></footer></div>
</template>
