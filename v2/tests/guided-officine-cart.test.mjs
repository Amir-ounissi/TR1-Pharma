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
test("comparaison de toute la marque après ajout : euros, hausse relative et nouveau taux",()=>{
  const second={...a,id:"second",tiers:[],price_ht:8,retail_ttc:17.5};
  const products=[a,second,b], selection={"test-a":3,second:3,"test-b":3};
  const before=guidedCart(products,brands,selection).groups[0];
  const offer=before.suggestion;
  const after=guidedCart(products,brands,{...selection,[offer.productId]:offer.target}).groups[0];
  assert.equal(offer.comparison.scope,"brand");
  assert.equal(offer.comparison.current,before.margin);
  assert.equal(offer.comparison.projected,after.margin);
  assert.equal(offer.moreMargin,after.margin-before.margin);
  assert.equal(offer.addedCost,after.amount-before.amount);
  assert.equal(offer.comparison.currentRate,100*before.margin/before.revenue);
  assert.equal(offer.comparison.projectedRate,100*after.margin/after.revenue);
  assert.equal(offer.comparison.relativeGain,100*(after.margin-before.margin)/before.margin);
});
test("si une autre référence est incomplète le chiffre est limité au produit",()=>{
  const result=guidedCart([a,{...a,id:"without-pvc",retail_ttc:null}],brands,{"test-a":3,"without-pvc":3});
  assert.equal(result.groups[0].margin,null);
  assert.equal(result.groups[0].suggestion.comparison.scope,"product");
  assert.equal(result.groups[0].suggestion.comparison.current,cartLine(a,3).margin);
  const incomplete=guidedCart([{...a,vat_rate:null}],brands,{"test-a":3});
  assert.equal(incomplete.groups[0].suggestion.comparison,null);
  assert.equal(incomplete.groups[0].suggestion.moreMargin,null);
});
test("ne pas donner de hausse relative sur une marge de départ négative",()=>{
  const offer=guidedCart([{...a,vat_rate:0,retail_ttc:9.5}],brands,{"test-a":3}).groups[0].suggestion;
  assert.equal(offer.comparison.current,-150);
  assert.equal(offer.comparison.projected,300);
  assert.equal(offer.comparison.relativeGain,null);
});
