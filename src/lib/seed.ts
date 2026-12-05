import { day, DEMO_DATE } from './format';
import type { BusinessData, Business, Product, Transaction, EmissionFactor } from './types';

export const businesses: Business[] = [
  { id: 'bakery', name: 'Green Crust Bakery', kind: 'Bakery', area: 'Dhanmondi, Dhaka', owner: 'Ayesha Rahman' },
  { id: 'grocery', name: 'Shapla Grocers', kind: 'Grocery', area: 'Mirpur, Dhaka', owner: 'Nusrat Karim' },
  { id: 'restaurant', name: 'Dhaka Table', kind: 'Restaurant', area: 'Banani, Dhaka', owner: 'Tahsin Ahmed' },
  { id: 'cart', name: 'Lake Road Bites', kind: 'Food cart', area: 'Ramna, Dhaka', owner: 'Anika Islam' }
];
const catalog: [string, string, number, number, number][] = [
 ['Butter croissant','Pastries',47,115,.065], ['White bread','Bread',30,70,.40], ['Chocolate cake','Cakes',350,790,.6], ['Chicken sandwich','Sandwiches',78,170,.19], ['Iced coffee','Beverages',50,140,.26], ['Whole wheat bread','Bread',39,95,.42], ['Chocolate croissant','Pastries',55,130,.075], ['Vegetable sandwich','Sandwiches',49,115,.17], ['Blueberry muffin','Pastries',38,95,.09], ['Chocolate chip cookie','Cookies',21,55,.05], ['Milk tea','Beverages',18,55,.2], ['Espresso','Beverages',26,95,.03], ['Cinnamon roll','Pastries',40,110,.09], ['Sesame bun','Bread',14,35,.06], ['Sourdough loaf','Bread',82,230,.51], ['Garlic bread','Bread',36,110,.19], ['Baguette','Bread',28,90,.27], ['Vanilla cake','Cakes',280,690,.55], ['Carrot cake','Cakes',290,740,.56], ['Fudge brownie','Cakes',50,125,.09], ['Oat cookie','Cookies',18,50,.045], ['Butter biscuit','Cookies',17,45,.042], ['Lemon tart','Pastries',53,145,.10], ['Apple turnover','Pastries',44,120,.09], ['Tuna sandwich','Sandwiches',81,185,.18], ['Paneer sandwich','Sandwiches',63,155,.18], ['Flat white','Beverages',42,135,.19], ['Americano','Beverages',29,105,.15], ['Lemon iced tea','Beverages',26,85,.23], ['Hot chocolate','Beverages',43,125,.21]
];
const other: Record<string, string[]> = { grocery: ['Miniket rice', 'Masoor dal', 'Mustard oil', 'Fresh milk', 'Free-range eggs', 'Red onions', 'Green chilies', 'Potatoes'], restaurant: ['Chicken biryani','Beef bhuna','Vegetable khichuri','Dal and rice','Fish curry','Paratha','Borhani','Firni'], cart: ['Chicken roll','Vegetable singara','Piyaju','Chotpoti','Lemon soda','Jhal muri','Egg toast','Milk tea'] };
export const factors: EmissionFactor[] = [
 { id:'power', label:'Electricity', value:.59, unit:'kWh', scope:'Scope 2' },
 { id:'fuel', label:'Cooking gas', value:2.98, unit:'kg LPG', scope:'Scope 1' },
 { id:'water', label:'Water supply', value:.31, unit:'m³', scope:'Scope 3' },
 { id:'waste', label:'Food waste', value:2.5, unit:'kg food waste', scope:'Scope 3' },
 { id:'pack', label:'Packaging', value:1.7, unit:'kg packaging', scope:'Scope 3' },
 { id:'transport', label:'Transport', value:.19, unit:'km', scope:'Scope 3' }
];
function random(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
export function seedBusiness(business: Business, index = 0): BusinessData {
  const rng = random(7401 + index * 687);
  const int = (min: number, max: number) => min + Math.floor(rng() * (max - min + 1));
  const products: Product[] = (other[business.id] ?? catalog.map(row => row[0])).map((name,i) => {
    const [,category,cost,price,weight] = catalog[i];
    return {id:'p'+(i+1), sku:'IMU-'+String(i+1).padStart(3,'0'), name, category: index ? ['Featured','Staples','Fresh goods'][i%3] : category, cost, price, weight, unit:'unit', reorder: 12 + i%7, supplier: 's'+(i%3+1), perishable: category !== 'Cookies' };
  });
  const batches = products.flatMap((product,i) => [
    { id:'batch-a-'+product.id, product:product.id, quantity: i === 1 ? 8 : int(14,45), expiry: day(i%7===0 ? 1 : i%11===0 ? -1 : i%7+3) },
    { id:'batch-b-'+product.id, product:product.id, quantity: i === 1 ? 0 : int(8,26), expiry:day(i%7+9) }
  ]);
  const transactions: Transaction[] = [];
  const expenses: BusinessData['expenses'] = [];
  const waste: BusinessData['waste'] = [];
  const resources: BusinessData['resources'] = [];
  for(let offset=-103; offset<=0; offset++) {
    const date=day(offset);
    const weekday=new Date(date+'T12:00:00+06:00').getUTCDay();
    const wave=[1.02, .86, 1.13, .88, 1.22, 1.41, 1.24][weekday] * (1+(offset+103)*.003);
    const samples=offset===0 ? 20 : Math.round(int(14,26)*wave);
    for(let j=0;j<samples;j++) {
      const first=Math.floor(Math.pow(rng(),2.5)*products.length);
      const selection=[products[first],products[(first+int(1,products.length-1))%products.length]];
      const items=selection.slice(0, j%4===0 ? 1 : 2).map(p=>({ product:p.id,name:p.name,quantity:int(1,4),price:p.price,cost:p.cost }));
      const subtotal=items.reduce((sum,item)=>sum+item.price*item.quantity,0);
      const discount=j%11===0 ? Math.round(subtotal*.05) : 0;
      const hour=j%4===0 ? int(8,12) : int(14,21);
      transactions.push({ id:'TX-'+(1001+transactions.length), date,hour,items,subtotal,discount,tax:0,total:subtotal-discount,method:['Cash','bKash','Card','bKash'][j%4] });
    }
    expenses.push({id:'EXP-'+offset,label:'Daily operating allocation',category:'Labor',date,amount:int(1540,1950)}, {id:'UTIL-'+offset,label:'Utilities allocation',category:'Utilities',date,amount:int(480,790)});
    if(offset%2===0) {
      const product=products[Math.floor(Math.pow(rng(),2)*products.length)];
      const quantity=int(3,13);
      waste.push({id:'W-'+offset,product:product.id,quantity,weight:quantity*product.weight,loss:quantity*product.cost,reason:['Unsold products','Preparation waste','Expired','Overstock'][Math.abs(offset/2)%4],date});
    }
    ['power','water','fuel','pack','transport'].forEach((factor,i)=>resources.push({id:factor+offset,date,factor,quantity:int([12,1,2,1,6][i],[23,3,4,3,13][i])}));
  }
  const signals: BusinessData['signals'] = [
    {id:'sig1',category:'Weather',name:'Cool, clear Friday',description:'Cooler evenings coincide with more hot drink orders in this demo dataset.',date:day(6),impact:8},
    {id:'sig2',category:'Local event',name:'Dhanmondi weekend market',description:'A neighborhood market may bring additional afternoon foot traffic.',date:day(1),impact:12},
    {id:'sig3',category:'Education',name:'University exam week',description:'Nearby campus schedules suggest a shift toward quick lunch orders.',date:day(3),impact:6},
    {id:'sig4',category:'Holiday',name:'Victory Day',description:'The public holiday may shift office and neighborhood demand.',date:'2026-12-16',impact:14},
    {id:'sig5',category:'Seasonality',name:'Winter menu demand',description:'December foot traffic and winter menu preferences are modeled as demo assumptions.',date:day(5),impact:5},
    {id:'sig6',category:'Office activity',name:'Weekday lunch traffic',description:'Nearby offices contribute to weekday lunchtime demand assumptions.',date:day(2),impact:3},
    {id:'sig7',category:'School schedule',name:'School dismissal window',description:'Sample school schedules suggest a late-afternoon shift.',date:day(4),impact:4}
  ];
  const actions = [
    { title:`Prepare more ${products[1].name.toLowerCase()}`, category:'Demand', reason:'The weekend market and recent sales point to a stronger morning. Review the forecast before increasing production.', priority:'High', impact:2840, confidence:88, link:'forecasting', group:'bread' },
    { title:`Review ${products[0].name.toLowerCase()} stock`, category:'Inventory', reason:'A batch is approaching its use-by date. Prioritize the earliest safe batch and review your closing stock.', priority:'High', impact:1680, carbon:3.2, confidence:83, link:'inventory', group:'pastry' },
    { title:'Reduce evening pastry production', category:'Waste', reason:'Pastry demand drops near closing. A smaller second batch could reduce unsold units.', priority:'Medium', impact:1260, carbon:2.1, confidence:79, link:'waste', group:'pastry' },
    { title:'Review overnight electricity use', category:'Energy', reason:'Meter activity suggests a higher overnight base load. Review equipment schedules.', priority:'Medium', impact:920, carbon:4.8, confidence:74, link:'sustainability', group:'energy' },
    { title:'Review upcoming supplier deliveries', category:'Suppliers', reason:'An open order may arrive close to a demand increase.', priority:'Low', impact:650, confidence:71, link:'purchases', group:'supplier' }
  ];
  const recommendations: BusinessData['recommendations']=actions.map((rec,i)=>({...rec,id:'R'+i,date:day(-i),status:'New'}));
  return {business,products,batches,transactions,waste,expenses,resources,signals,recommendations, budget:95000,hours:'08:00–21:00',plan:'Professional',movements:[],scenarios:[],reports:[],conversations:[],connections:[],
   suppliers:[{id:'s1',name:'Dhaka Wholesale Foods',area:'Karwan Bazar',lead:2,reliability:96},{id:'s2',name:'Shapla Dairy Supply',area:'Tejgaon',lead:1,reliability:92},{id:'s3',name:'Bengal Pantry Co.',area:'Mohammadpur',lead:3,reliability:89}],
   orders:products.slice(0,6).map((p,i)=>({id:'PO-'+(208+i),product:p.id,supplier:p.supplier,quantity:24+i*4,cost:p.cost,date:day(i-3),status:i<2?'Received':i<4?'Expected':'Draft'})),
   notifications:recommendations.map((rec,i)=>({id:'N'+i,title:rec.title,detail:rec.reason,category:rec.category,priority:rec.priority,date:rec.date,link:rec.link,read:false})),
   listings:[{id:'L1',name:products[1].name,quantity:12,pickup:'17:00–19:00, Dhanmondi',type:'Donation',category:products[1].category}],
   activity:[{id:'a1',label:'Weekend demand forecast updated',date:DEMO_DATE},{id:'a2',label:'Purchase order PO-209 received',date:day(-1)},{id:'a3',label:'Weekly waste review recorded',date:day(-2)}]
  };
}
export const seedAll = () => Object.fromEntries(businesses.map((business,i)=>[business.id,seedBusiness(business,i)]));
