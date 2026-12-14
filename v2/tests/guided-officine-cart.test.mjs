import assert from "node:assert/strict";
import {test} from "node:test";
import {cartCheckoutBlockers, cartLine, guidedCart, priceChoices, quantityCorrection} from "../src/lib/catalogue/officine-cart.ts";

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

test("blocage exact par marque, en unités facturées et en euros HT, jamais le franco",()=>{
  const brandsWithRules=[
    {...brands[0],terms:{minimum_order_units:12,minimum_order_ht:60,free_shipping_from_ht:65}},
    {...brands[1],terms:{minimum_order_units:6,free_shipping_from_ht:190,shipping_fee_ht:8}},
  ];
  const cart=guidedCart([a,b],brandsWithRules,{"test-a":6,"test-b":6});
  assert.equal(cart.shipping[1].left,7000);
  assert.equal(cart.groups[1].free,1);
  assert.equal(cart.groups[0].suggestion.target,12);
  assert.deepEqual(cartCheckoutBlockers(cart),[
    {kind:"minimum",brandSlug:"a",brandName:"A",unitsLeft:6,valueLeft:600},
  ]);
});

test("indiquer la référence hors barème avant un minimum calculé sur un panier partiel",()=>{
  const cart=guidedCart([a,b],brands,{"test-a":1,"test-b":3});
  assert.equal(cart.invalid,true);
  assert.equal(cart.knownMinimumBlocked,true);
  assert.deepEqual(cartCheckoutBlockers(cart),[
    {kind:"quantity",brandSlug:"a",brandName:"A",productId:"test-a",productName:"Exemple A",rule:"Par lots de 3 unités, minimum 3 unités.",editable:true},
    {kind:"minimum",brandSlug:"b",brandName:"B",unitsLeft:0,valueLeft:2000},
  ]);
});

test("une référence sans barème propose de retirer la ligne, pas de saisir un autre nombre",()=>{
  const cart=guidedCart([{...a,price_ht:null}],brands,{"test-a":3});
  const [blocker]=cartCheckoutBlockers(cart);
  assert.equal(blocker.kind,"quantity");
  assert.equal(blocker.editable,false);
  assert.match(blocker.rule,/Retirez cette référence/);
});

test("indiquer le conditionnement exact sans ignorer les quantités d’offre hors lot",()=>{
  assert.equal(quantityCorrection(b),"Quantités prévues : 3, 6 unités.");
  assert.equal(quantityCorrection({...a,min_qty:3,qty_step:6,tiers:[]}),"Minimum 3 unités, puis par pas de 6.");
  assert.match(quantityCorrection({...a,min_qty:6,qty_step:6,tiers:[{min_qty:10,price_ht:8,offerQuantity:true}]}),
    /^Par lots de 6 unités.*Autres quantités proposées dans les paliers.$/);
});

test("un franco groupé non atteint ne bloque pas, même avec des frais non renseignés",()=>{
  const activeBrands=brands.map(brand=>({...brand,terms:{}}));
  const cart=guidedCart([a,b],activeBrands,{"test-a":3,"test-b":6},[{name:"Groupe",brands:["a","b"],franco:{"2":20000}}]);
  assert.equal(cart.shipping[0].left,5000);
  assert.equal(cart.shipping[0].fee,null);
  assert.equal(cart.invalid,false);
  assert.equal(cart.knownMinimumBlocked,false);
  assert.deepEqual(cartCheckoutBlockers(cart),[]);
});
