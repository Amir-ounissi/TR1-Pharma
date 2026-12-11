import assert from "node:assert/strict";
import {test} from "node:test";
import {cartLine, guidedCart, priceChoices} from "../src/lib/catalogue/officine-cart.ts";

const a={id:"test-a",brand_slug:"a",name:"Exemple A",price_ht:10,retail_ttc:17,vat_rate:5.5,min_qty:3,qty_step:3,
  tiers:[{min_qty:6,price_ht:9},{min_qty:12,price_ht:8}]};
const b={id:"test-b",brand_slug:"b",name:"Exemple B",price_ht:20,retail_ttc:30,vat_rate:5.5,min_qty:3,qty_step:3,
  tiers:[{min_qty:6,price_ht:20,free_qty:1}],exact:true};
const brands=[{slug:"a",name:"A",terms:{minimum_order_units:3,free_shipping_from_ht:25}},{slug:"b",name:"B",terms:{minimum_order_ht:80,free_shipping_from_ht:85}}];
test("quantité basse illégale ne contribue pas au franco",()=>{
  const result=guidedCart([a,b],brands,{"test-a":1,"test-b":3});
  assert.equal(result.invalid,true);
  assert.equal(result.groups[0].amount,0);
  assert.equal(result.shipping[0].left,null);
  assert.equal(result.groups[1].amount,6000);
});
test("minimum, franco et remise maximale sont trois choses distinctes",()=>{
  const result=guidedCart([a,b],brands,{"test-a":3,"test-b":3});
  assert.equal(result.groups[0].minimumReached,true);
  assert.equal(result.groups[1].valueLeft,2000);
  assert.equal(result.shipping[1].left,2500);
  assert.equal(result.groups[0].suggestion.target,6);
  assert.equal(priceChoices(a).at(-1).discount,2000);
});
test("seul un regroupement documenté cumule la livraison sans cumuler les minimums",()=>{
  const cfg=[{name:"Groupe vérifié",brands:["a","b"],franco:{"2":9500}}];
  const result=guidedCart([a,b],brands,{"test-a":3,"test-b":3},cfg);
  assert.equal(result.shipping.length,1);
  assert.equal(result.shipping[0].left,500);
  assert.equal(result.groups[1].valueLeft,2000);
});
test("absence de seuil groupé ne donne pas une fausse livraison gratuite",()=>{
  const result=guidedCart([a,b],brands,{"test-a":3,"test-b":3},[{name:"Groupe",brands:["a","b"],franco:{}}]);
  assert.equal(result.shipping[0].threshold,null); assert.equal(result.shipping[0].left,null);
});
test("les unités offertes rentrent dans la marge mais pas dans la facture",()=>{
  const line=cartLine(b,6);assert.equal(line.cost,12000); assert.equal(line.free,1);
  assert.ok(line.revenue>cartLine({...b,tiers:[],exact:false},6).revenue);
  assert.equal(cartLine(b,9).error,true);
});
test("ne pas afficher de marge si le PVC ou la TVA fait défaut",()=>{
  const result=guidedCart([{...a,vat_rate:null}],brands,{"test-a":3});
  assert.equal(result.revenuesComplete,false);assert.equal(result.groups[0].margin,null);
});
test("une référence complète son prochain palier, pas le maximum par défaut",()=>{
  const result=guidedCart([a],brands,{"test-a":3});
  assert.equal(result.groups[0].suggestion.unitDelta,3);
  assert.equal(result.groups[0].suggestion.addedCost,2400);
});
