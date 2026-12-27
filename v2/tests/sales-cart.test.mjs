import test from "node:test";
import assert from "node:assert/strict";
import {guidedCart} from "../src/lib/catalogue/officine-cart.ts";
const product=(id,brand_slug,extra={})=>({id,brand_slug,name:id,price_ht:5,min_qty:1,qty_step:1,tiers:[],...extra});
const masks=Array.from({length:4},(_,i)=>product("m"+i,"biodance",{salesMask:true,tiers:[{min_qty:12,price_ht:4},{min_qty:24,price_ht:3}]}));
const amalfi=[{name:"AMALFI",brands:["biodance","dr-althea"],franco:{"1":25000,"2":25000}}];
const range=slug=>({slug,name:slug});
const brands=["biodance","dr-althea"].map(range);

test("Biodance · contrôle des lots et des paliers cumulés",()=>{
  const short=guidedCart(masks,brands,{m0:3},amalfi);
  assert.equal(short.maskMissing,1);
  assert.equal(short.knownMinimumBlocked,true);
  const low=guidedCart(masks,brands,{m0:2,m1:2},amalfi);
  assert.equal(low.knownMinimumBlocked,false);
  assert.equal(low.shipping[0].left,null);
  const priced=guidedCart(masks,brands,{m0:3,m1:3,m2:3,m3:3},amalfi);
  assert.equal(priced.amount,4800);
  assert.equal(priced.shipping[0].left,20200);
  const full=guidedCart([...masks,product("s","dr-althea")],brands,{m0:12,m1:12,s:36},amalfi);
  assert.equal(full.amount,25200);
  assert.equal(full.shipping[0].left,0);
});
test("Pas de cumul hors des quatre masques, ni entre deux tarifs différents",()=>{
  const ordinary=guidedCart([product("x","biodance")],brands,{x:6});
  assert.equal(ordinary.knownMinimumBlocked,false);
  const different=guidedCart([masks[0],{...masks[1],tiers:[]}],brands,{m0:6,m1:6});
  assert.equal(different.pooledPrice,null);
});
test("VK Swiss · minimum, UG à l’implantation et réassort",()=>{
 const products=Array.from({length:6},(_,i)=>product("v"+i,"vk-swiss",{min_qty:6,qty_step:6}));
 const refs=[{...range("vk-swiss"),implantation:{productIds:products.map(p=>p.id),minimumPaid:24,unitsPerReference:12,giftPerReference:1}}];
 assert.equal(guidedCart(products,refs,{v0:12}).knownMinimumBlocked,true);
 const full=Object.fromEntries(products.map(p=>[p.id,12]));
 assert.equal(guidedCart(products,refs,full).free,6);
 assert.equal(guidedCart(products,refs,full,[],{reorderBrands:["vk-swiss"]}).free,0);
});
test("Deux marques Althesia autorisées sans Vitalora",()=>{
 const g=["bloomster","noto"],f=[{name:"Althesia Pharma",brands:g,franco:{"1":20000,"2":30000}}];
 const cart=guidedCart(g.map(b=>product(b,b)),g.map(range),{bloomster:12,noto:12},f);
 assert.equal(cart.shipping[0].left,18000);
});
