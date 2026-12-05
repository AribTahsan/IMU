import { describe, expect, it } from 'vitest';
import { answer, checkout, receive, recordWaste } from '../../src/lib/services';
import { accuracy, carbon, finance, forecast, simulate, stock, uniqueOpportunity } from '../../src/lib/calculations';
import { day, DEMO_DATE } from '../../src/lib/format';
import { businesses, seedBusiness } from '../../src/lib/seed';

const fresh=()=>seedBusiness(businesses[0]);
const from=day(-29);

describe('shared demo ledger',()=>{
 it('seeds identical history and reconciles sales, costs, and recorded waste',()=>{
  const source=fresh(), result=finance(source,from,DEMO_DATE);
  const sales=source.transactions.filter(t=>t.date>=from);
  expect(source.transactions).toEqual(fresh().transactions);
  expect(new Set(source.transactions.map(t=>t.date)).size).toBeGreaterThanOrEqual(90);
  expect(result.revenue).toBe(sales.reduce((s,t)=>s+t.total-t.tax,0));
  expect(result.gross).toBe(result.revenue-result.cogs);
  expect(result.weight).toBeCloseTo(source.waste.filter(w=>w.date>=from).reduce((sum,w)=>sum+w.weight,0));
  expect(result.net).toBe(result.gross-result.expenses-result.loss);
 });
 it('adds checkout revenue, removes stock in expiry order and leaves previous state intact',()=>{
  const source=fresh();
  const {data,transaction}=checkout(source,{quantities:{p1:2},discount:10,tax:5,method:'bKash'});
  expect(stock(data,'p1')).toBe(stock(source,'p1')-2);
  expect(data.batches.find(b=>b.id==='batch-a-p1')!.quantity).toBe(source.batches.find(b=>b.id==='batch-a-p1')!.quantity-2);
  expect(finance(data,from,DEMO_DATE).revenue-finance(source,from,DEMO_DATE).revenue).toBe(transaction.total-transaction.tax);
  expect(data.activity[0].id).toBe(transaction.id);
  expect(()=>checkout(source,{quantities:{p1:1,p2:10000},discount:0,tax:0,method:'Cash'})).toThrow(/stock/);
  expect(source.movements).toHaveLength(0);
 });
 it('refuses expired-only inventory at checkout',()=>{
  const source=fresh();
  const expired={...source,batches:source.batches.map(b=>b.product==='p1'?{...b,expiry:day(-1)}:b)};
  expect(()=>checkout(expired,{quantities:{p1:1},discount:0,tax:0,method:'Cash'})).toThrow(/stock/);
 });
 it('receives purchases once, removes recorded waste and uses documented emission factors',()=>{
  const source=fresh(), order=source.orders.find(o=>o.status==='Expected')!;
  const received=receive(source,order.id);
  expect(stock(received,order.product)).toBe(stock(source,order.product)+order.quantity);
  expect(()=>receive(received,order.id)).toThrow(/already been received/);
  const next=recordWaste(received,order.product,2,'Damaged');
  const latest=next.waste.at(-1)!;
  expect(stock(next,order.product)).toBe(stock(received,order.product)-2);
  expect(finance(next,from,DEMO_DATE).loss-finance(received,from,DEMO_DATE).loss).toBe(latest.loss);
  expect(carbon(next,from,DEMO_DATE).find(c=>c.factor.id==='waste')?.amount).toBeCloseTo(finance(next,from,DEMO_DATE).weight*2.5);
 });
 it('keeps predictions deterministic and separates historical actuals from future estimates',()=>{
  const data=fresh();
  const points=forecast(data,'p1',7);
  expect(points).toEqual(forecast(data,'p1',7));
  expect(points.at(-1)?.actual).toBeNull();
  expect(points.at(-1)?.future).toBeGreaterThan(0);
  expect(accuracy(points).coverage).toBeLessThanOrEqual(100);
 });
 it('deduplicates overlapping recommendation estimates and answers from current state',()=>{
  const data=fresh();
  expect(uniqueOpportunity(data)).toBeLessThan(data.recommendations.reduce((s,r)=>s+r.impact,0));
  const context={route:'inventory',from,to:DEMO_DATE};
  const blank={...data,batches:[]};
  expect(answer('Which inventory should I prioritize selling?',blank,context).answer).toMatch(/no currently eligible/);
  expect(answer('What product creates the most waste?',data,context).link).toBe('waste');
  expect(answer('Can you write a novel?',data,context).answer).toMatch(/demo advisor/);
 });
});
describe('scenario accounting',()=>{
 it('caps units sold, separates unsold from discarded, and does not double count waste',()=>{
  const result=simulate({produced:100,purchased:0,demand:80,wasteRate:25,price:100,cost:50,discount:20,hours:0,energy:0},.5);
  expect(result.units).toBe(80);
  expect(result.unsold).toBe(20);
  expect(result.discarded).toBe(5);
  expect(result.revenue).toBe(6400);
  expect(result.contribution).toBe(1400);
  expect(result.waste).toBe(2.5);
  expect(result.emissions).toBe(6.25);
 });
 it('bounds impossible inputs',()=>{
  const result=simulate({produced:-9,purchased:0,demand:-4,wasteRate:300,price:-8,cost:-5,discount:-20,hours:-1,energy:0},.5);
  expect(result.units).toBe(0);
  expect(result.contribution).toBe(0);
 });
});
