import { expect, test, type Page } from '@playwright/test';
import { seedAll } from '../../src/lib/seed';

async function ledger(page:Page){
 return page.evaluate(()=>{const saved=JSON.parse(localStorage.getItem('imu-demo-v1')??'{}');return saved.state.data[saved.state.active];});
}
async function dismiss(page:Page){await page.getByRole('button',{name:'Close',exact:true}).click();}
test('public demo opens the dashboard and navigates with keyboard search',async({page},testInfo)=>{
 const errors:string[]=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/');
 await expect(page.getByRole('heading',{name:/Run smarter/})).toBeVisible();
 if(process.env.IMU_CAPTURE_PREVIEWS){
  await page.getByRole('img',{name:'Revenue, Gross profit, Expenses, Forecast by period'}).locator('svg').first().waitFor();
  await page.screenshot({path:testInfo.outputPath('landing.png'),animations:'disabled'});
 }
 await page.getByRole('link',{name:'Explore live demo'}).click();
 await expect(page.getByRole('heading',{name:/Good afternoon, Ayesha/})).toBeVisible();
 await expect(page.getByText('Total revenue',{exact:true})).toBeVisible();
 if(process.env.IMU_CAPTURE_PREVIEWS){
  await page.getByRole('img',{name:'Revenue, Gross profit, Expenses, Forecast by period'}).locator('svg').first().waitFor();
  await page.screenshot({path:testInfo.outputPath('dashboard.png'),animations:'disabled'});
 }
 await page.keyboard.press('Control+k');
 await page.getByRole('textbox',{name:'Search workspaces and records'}).fill('Demand Forecasting');
 await page.keyboard.press('Enter');
 await expect(page.getByRole('heading',{name:'Demand Forecasting',exact:true})).toBeVisible();
 await page.getByLabel('Forecast product').selectOption('p1');
 await expect(page.getByText('Butter croissant · actual sales and simulated predictions')).toBeVisible();
 expect(errors).toEqual([]);
});
test('checkout, receiving and waste persist and reconcile',async({page})=>{
 await page.goto('/dashboard/sales');
 await page.getByRole('button',{name:'New sale'}).click();
 await page.getByRole('button',{name:'Add Butter croissant',exact:true}).click();
 await page.getByRole('button',{name:'Preview checkout'}).click();
 await page.getByRole('button',{name:'Complete demo sale'}).click();
 await expect(page.getByRole('heading',{name:'Receipt preview'})).toBeVisible();
 const afterSale=await ledger(page);
 expect(afterSale.movements.at(-1).quantity).toBe(-1);
 const transaction=afterSale.transactions.at(-1).id;
 await dismiss(page);
 await page.reload();
 await expect(page.getByRole('button',{name:transaction,exact:true})).toBeVisible();
 await page.getByRole('link',{name:'Purchases',exact:true}).click();
 await page.getByRole('button',{name:'Receive',exact:true}).first().click();
 await page.getByRole('button',{name:'Confirm stock receipt'}).click();
 await expect(page.getByText('Purchase received and stock updated')).toBeVisible();
 const afterReceipt=await ledger(page);
 expect(afterReceipt.movements.at(-1).quantity).toBeGreaterThan(0);
 await page.getByRole('link',{name:'Waste Management',exact:true}).click();
 await page.getByRole('button',{name:'Log waste',exact:true}).click();
 await expect(page.getByRole('dialog',{name:'Log food waste'})).toBeVisible();
 await page.getByRole('dialog').getByRole('combobox',{name:'Product',exact:true}).selectOption('p1');
 await page.getByLabel('Units discarded').fill('2');
 await page.getByRole('button',{name:'Record waste',exact:true}).click();
 await expect(page.getByText('Waste recorded and inventory updated')).toBeVisible();
 const afterWaste=await ledger(page);
 expect(afterWaste.waste.at(-1).quantity).toBe(2);
 expect(afterWaste.movements.at(-1).quantity).toBe(-2);
});
test('business switching, localization, theme and reset operate locally',async({page})=>{
 await page.goto('/dashboard');
 await page.getByLabel('Switch business or branch').click();
 await page.getByRole('button',{name:'Shapla Grocers'}).click();
 await expect(page.getByRole('heading',{name:/Good afternoon, Nusrat/})).toBeVisible();
 await page.getByLabel('Switch business or branch').click();
 await page.getByLabel('Language',{exact:true}).click();
 await page.getByRole('button',{name:'বাংলা'}).click();
 await expect(page.getByRole('heading',{name:/স্বাগতম/})).toBeVisible();
 await page.getByLabel('Language',{exact:true}).click();
 await page.getByLabel('Theme',{exact:true}).click();
 await page.getByRole('button',{name:'Dark',exact:true}).click();
 await expect(page.locator('html')).toHaveClass(/dark/);
 await page.goto('/dashboard/settings');
 await expect(page.locator('html')).toHaveClass(/dark/);
 await page.getByRole('button',{name:'Reset demo data',exact:true}).click();
 await page.getByRole('button',{name:'Reset all demo records'}).click();
 await expect(page.getByText('Demo records reset')).toBeVisible();
 expect((await ledger(page)).business.name).toBe('Green Crust Bakery');
});
test('recommendation decisions and advisor responses survive reload',async({page})=>{
 await page.goto('/dashboard/recommendations');
 await page.getByRole('button',{name:/Prepare more white bread/}).click();
 await page.getByRole('button',{name:'Accept',exact:true}).click();
 await dismiss(page);
 await page.reload();
 await expect(page.getByText('Demand · Accepted')).toBeVisible();
 await page.getByRole('link',{name:'AI Advisor',exact:true}).click();
 await page.getByRole('button',{name:'What product creates the most waste?'}).click();
 await expect(page.getByText('Cost of discarded stock')).toBeVisible();
 await page.reload();
 await expect(page.getByText('Cost of discarded stock')).toBeVisible();
});
test('onboarding validation and report export',async({page})=>{
 await page.goto('/onboarding');
 await page.getByRole('button',{name:'Continue',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Business information'})).toBeVisible();
 await page.getByRole('button',{name:'Load sample profile'}).click();
 for(let i=0;i<7;i++)await page.getByRole('button',{name:'Continue',exact:true}).click();
 await page.getByRole('button',{name:'Review setup'}).click();
 await expect(page.getByRole('heading',{name:'Review your demo workspace'})).toBeVisible();
 await page.getByRole('button',{name:'Open demo dashboard'}).click();
 await page.getByRole('link',{name:'Generate report'}).click();
 await page.getByRole('button',{name:'Generate report',exact:true}).click();
 const download=page.waitForEvent('download');
 await page.getByRole('button',{name:'Export report CSV'}).click();
 expect((await download).suggestedFilename()).toBe('daily-business-briefing.csv');
});
async function assertNoOverflow(page:Page,width:number){
 const result=await page.evaluate(()=>({width:document.documentElement.scrollWidth,overflow:Array.from(document.querySelectorAll('body *')).filter(el=>el.getBoundingClientRect().right>innerWidth+1).slice(0,8).map(el=>el.tagName+'.'+el.getAttribute('class'))}));
 expect(result.width,result.overflow.join(', ')).toBeLessThanOrEqual(width);
}
test('tablet and mobile use a navigation drawer without page overflow',async({page})=>{
 for(const viewport of [{width:834,height:1112},{width:390,height:844}]){
  await page.setViewportSize(viewport);
  await page.goto('/dashboard');
  await expect(page.getByRole('heading',{name:/Good afternoon/})).toBeVisible();
  await assertNoOverflow(page,viewport.width);
  await page.getByRole('button',{name:'Open workspace menu'}).click();
  await page.getByRole('dialog').getByRole('link',{name:'What-If Simulator',exact:true}).click();
  await expect(page.getByRole('heading',{name:'What-If Simulator',exact:true})).toBeVisible();
  await page.getByRole('spinbutton',{name:'Production quantity',exact:true}).fill('80');
  await expect(page.getByRole('spinbutton',{name:'Production quantity',exact:true})).toHaveValue('80');
  await assertNoOverflow(page,viewport.width);
 }
});
test('all dashboard workspaces render their primary view',async({page})=>{
 const screens={sales:'Sales & POS',inventory:'Inventory',purchases:'Purchases',suppliers:'Suppliers',analytics:'Business Analytics',forecasting:'Demand Forecasting',finance:'Financial Intelligence',location:'Location Intelligence',waste:'Waste Management',sustainability:'Carbon & Impact',advisor:'AI Business Advisor',simulator:'What-If Simulator',recommendations:'Recommendations',community:'Community Intelligence',surplus:'Surplus Exchange',reports:'Reports',integrations:'Integrations',settings:'Settings',notifications:'Notifications',billing:'Subscription'};
 const errors:string[]=[];
 page.on('pageerror',error=>errors.push(error.message));
 test.setTimeout(120_000);
 for(const [route,title] of Object.entries(screens)){
  const response=await page.goto('/dashboard/'+route);
  expect(response?.status()).toBe(200);
  await expect(page.getByRole('heading',{name:title,exact:true,level:1})).toBeVisible();
 }
 expect(errors).toEqual([]);
});
test('simulated authentication and separate administration render',async({page})=>{
 await page.goto('/login');
 await page.getByRole('button',{name:'Sign in to demo'}).click();
 await expect(page.getByText('Enter a valid email address.')).toBeVisible();
 await page.getByRole('link',{name:'Forgot password?'}).click();
 await expect(page.getByRole('heading',{name:'Reset demo password'})).toBeVisible();
 await page.getByRole('textbox',{name:'Email'}).fill('sample@example.test');
 await page.getByRole('button',{name:'Simulate reset request'}).click();
 await expect(page.getByText('Reset request simulated.',{exact:false})).toBeVisible();
 await page.goto('/register');
 await expect(page.getByRole('heading',{name:'Set up your demo workspace'})).toBeVisible();
 await page.goto('/admin');
 await expect(page.getByRole('heading',{name:'Platform Administration'})).toBeVisible();
});
test('Vue opens records and preferences saved by the previous frontend',async({page})=>{
 const data=seedAll();
 data.bakery.business.name='Previously saved bakery';
 data.bakery.recommendations[0].status='Accepted';
 const existing={
  state:{active:'bakery',branch:'Main branch',data,preferences:{language:'en',notifications:true,privacy:true},from:'2026-11-06',to:'2026-12-05',days:30,collapsed:false},
  version:1,
 };
 await page.addInitScript(value=>{
  if(!localStorage.getItem('imu-demo-v1')){
   localStorage.setItem('imu-demo-v1',JSON.stringify(value));
   localStorage.setItem('theme','dark');
  }
 },existing);
 await page.goto('/dashboard/recommendations');
 await expect(page.getByText('Previously saved bakery',{exact:true})).toBeVisible();
 await expect(page.locator('html')).toHaveClass(/dark/);
 await expect(page.getByText('Demand · Accepted')).toBeVisible();
 await page.getByRole('button',{name:/Prepare more white bread/}).click();
 await page.getByRole('button',{name:'Postpone',exact:true}).click();
 await dismiss(page);
 await page.reload();
 await expect(page.getByText('Demand · Scheduled')).toBeVisible();
 expect((await ledger(page)).business.name).toBe('Previously saved bakery');
});
test('inventory dialogs save product details and create a saleable batch',async({page})=>{
 await page.goto('/dashboard/inventory');
 await page.getByRole('button',{name:'Add product',exact:true}).click();
 const create=page.getByRole('dialog',{name:'Add product'});
 await create.getByLabel('Product name').fill('Vue test loaf');
 await create.getByLabel('SKU').fill('VUE-LOAF');
 await create.getByLabel('Category').fill('Bread');
 await create.getByLabel('Cost (BDT)').fill('40');
 await create.getByLabel('Price (BDT)').fill('80');
 await create.getByLabel('Weight per unit (kg)').fill('0.4');
 await create.getByRole('button',{name:'Save product'}).click();
 await page.getByRole('textbox',{name:'Search records'}).fill('VUE-LOAF');
 await page.getByRole('button',{name:'Vue test loaf',exact:true}).click();
 await expect(page.getByRole('dialog',{name:'Vue test loaf'})).toBeVisible();
 await dismiss(page);
 await page.getByRole('button',{name:'Receive stock',exact:true}).click();
 const receive=page.getByRole('dialog',{name:'Receive stock'});
 await receive.getByRole('combobox',{name:'Product',exact:true}).selectOption({label:'Vue test loaf'});
 await receive.getByLabel('Quantity',{exact:true}).fill('5');
 await receive.getByRole('button',{name:'Record movement'}).click();
 await expect(page.getByRole('status')).toHaveText('Inventory updated');
 const data=await ledger(page);
 const product=data.products.find((p:{sku:string})=>p.sku==='VUE-LOAF');
 expect(data.batches.some((batch:{product:string;quantity:number})=>batch.product===product.id&&batch.quantity===5)).toBe(true);
});
