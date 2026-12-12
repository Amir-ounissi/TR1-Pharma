import test from "node:test";
import assert from "node:assert/strict";
import {guidedCart,cartLine,giftPriceComparison,neighbourQuantity,previewImplantationGift,priceChoices,tierUnitPrices} from "../src/lib/catalogue/officine-cart.ts";
import {registerHooks} from "node:module";
const hook=registerHooks({resolve(specifier,context,next){
  return next(specifier==="./officine-cart"&&context.parentURL?.endsWith("/restricted-trade-rules.ts")?specifier+".ts":specifier,context);
}});
const {bloomsterTiers,vkImplantationOffer,vkImplantationEans,includedInPrivateNoto}=await import("../src/lib/catalogue/restricted-trade-rules.ts");
hook.deregister();

const p=(id,brand_slug="vk-swiss",patch={})=>({id,brand_slug,name:id,price_ht:18,retail_ttc:32,vat_rate:5.5,min_qty:1,qty_step:1,tiers:[],...patch});
const vk=vkImplantationEans.map((ean,i)=>({...p("vk"+i),ean}));
const brands=[{slug:"vk-swiss",name:"VK SWISS",implantation:vkImplantationOffer(vk)}];
const select=values=>Object.fromEntries(values.map((q,i)=>["vk"+i,q]));
const basket=(values,reorder=false)=>guidedCart(vk,brands,select(values),[],{reorderBrands:reorder?["vk-swiss"]:[]});

test("VK 24 payantes panachées sans seuil par produit ni remise",()=>{
  assert.equal(basket([8,8,7]).knownMinimumBlocked,true);
  const c=basket([8,8,8]);
  assert.equal(c.paid,24);
  assert.equal(c.free,0);
  assert.equal(c.knownMinimumBlocked,false);
  assert.equal(c.groups[0].implantation.missing,48);
});
test("72 unités mal panachées ne donnent pas les six offertes",()=>{
  const c=basket([22,10,10,10,10,10]);
  assert.equal(c.paid,72);
  assert.equal(c.free,0);
  assert.equal(c.groups[0].implantation.missing,10);
  assert.equal(c.groups[0].implantation.changes.length,5);
});
test("12 de chaque, six offertes non facturées, marge HT estimée",()=>{
  const c=basket([12,12,12,12,12,12]);
  assert.equal(c.paid,72);
  assert.equal(c.free,6);
  assert.equal(c.amount,72*1800);
  assert.equal(c.groups[0].implantation.achieved,true);
  assert.ok(c.groups[0].implantation.marginDiff>0);
  assert.equal(basket([24,12,12,12,12,12]).free,6);
});
test("pas d’offre implantation sur le réassort ni de minimum artificiel",()=>{
  const small=basket([1],true);
  assert.equal(small.knownMinimumBlocked,false);
  assert.equal(small.groups[0].implantation,null);
  assert.equal(basket([12,12,12,12,12,12],true).free,0);
});
test("pas d’offre VK si une référence du lot n’est plus disponible",()=>{
  const partial=vk.slice(1);
  assert.deepEqual(vkImplantationOffer(partial).productIds,[]);
});
test("Bloomster : 6+1 et 12+3, pas de cumul inventé ni de palier si prix divergent",()=>{
  const q=p("b","bloomster",{price_ht:18.5,min_qty:3,qty_step:3});
  const b={...q,tiers:bloomsterTiers("3770034273035",q)};
  assert.equal(cartLine(b,6).free,1);
  assert.equal(cartLine(b,9).free,0);
  assert.equal(cartLine(b,12).free,3);
  assert.equal(cartLine(b,12).cost,12*1850);
  assert.ok(cartLine(b,6).suggestion.moreMargin>0);
  assert.deepEqual(bloomsterTiers("3770034273035",{...q,price_ht:18}),[]);
});
test("un conditionnement exceptionnel confirmé ne modifie pas les autres multiples",()=>{
  const b=p("exception","noto",{min_qty:3,qty_step:3,tiers:[{min_qty:10,price_ht:18,free_qty:1,offerQuantity:true}]});
  assert.equal(neighbourQuantity(b,9,1),10);
  assert.equal(neighbourQuantity(b,10,1),12);
  assert.equal(neighbourQuantity(b,10,-1),9);
  assert.equal(cartLine(b,10).free,1);
  assert.equal(cartLine(b,12).free,0);
  assert.equal(cartLine(b,11).error,true);
});
test("Vog : livraison distincte et pas de franco inventé sur sélection mixte",()=>{
  const products=[p("normal","vog-protect"),p("serum","vog-protect",{freightClass:"vog-serum"}),p("summer","vog-protect",{freightClass:"vog-special"})];
  const b=[{slug:"vog-protect",name:"Vog Protect",vogFreight:true}];
  assert.equal(guidedCart(products,b,{normal:8}).shipping[0].threshold,15000);
  assert.equal(guidedCart(products,b,{serum:8}).shipping[0].threshold,19900);
  assert.equal(guidedCart(products,b,{normal:8,serum:8}).shipping[0].threshold,null);
  assert.equal(guidedCart(products,b,{summer:8}).shipping[0].threshold,null);
});
test("une référence Nōto bloquée n’est pas ajoutée au panier",()=>{
  assert.equal(includedInPrivateNoto("3770019227541"),false);
  assert.equal(includedInPrivateNoto("3770019227046"),false);
  assert.equal(includedInPrivateNoto("3770019227558",true),true);
  assert.equal(includedInPrivateNoto("3770019227558",false),false);
});

test("la marge des six boîtes offertes reste la même avant et après le palier; le volume est à part",()=>{
  const entry=basket([8,8,8]).groups[0].implantation;
  const full=basket([12,12,12,12,12,12]).groups[0].implantation;
  assert.equal(entry.giftMargin,full.giftMargin);
  assert.equal(entry.marginDiff,entry.giftMargin+entry.volumeMargin);
  assert.equal(full.marginDiff,full.giftMargin);
});

test("comparatif UG à quantité livrée égale, sans modifier le total facturé",()=>{
  const q=p("b","bloomster",{price_ht:18.5,min_qty:3,qty_step:3});
  const product={...q,tiers:bloomsterTiers("3770034273035",q)};
  const six=cartLine(product,6), twelve=cartLine(product,12);
  assert.equal(six.cost,11100);
  assert.deepEqual(giftPriceComparison(six),{delivered:7,withoutGifts:12950,effective:1586});
  assert.equal(twelve.cost,22200);
  assert.deepEqual(giftPriceComparison(twelve),{delivered:15,withoutGifts:27750,effective:1480});
  assert.equal(giftPriceComparison(cartLine(product,9)),null);
  assert.equal(giftPriceComparison(cartLine(product,5)),null);
});
test("le comparatif utilise le tarif du palier, pas un prix plein fictif",()=>{
  const product=p("tier","vitalora",{tiers:[{min_qty:6,price_ht:15,free_qty:1}]});
  const line=cartLine(product,6);
  assert.equal(line.cost,9000);
  assert.deepEqual(giftPriceComparison(line),{delivered:7,withoutGifts:10500,effective:1286});
});
test("les paliers distinguent le catalogue, la remise et les offertes même quand elles se cumulent",()=>{
  const product=p("pilulier","vog-protect",{price_ht:2.49,min_qty:6,qty_step:6,tiers:[
    {min_qty:12,price_ht:1.99},{min_qty:24,price_ht:1.89,free_qty:2}
  ]});
  const levels=priceChoices(product);
  assert.deepEqual(levels.map(t=>tierUnitPrices(product,t)),[
    {catalogue:249,billed:249,discount:0,effectiveWithGifts:null},
    {catalogue:249,billed:199,discount:2008,effectiveWithGifts:null},
    {catalogue:249,billed:189,discount:2410,effectiveWithGifts:174},
  ]);
  assert.equal(cartLine(product,24).cost,4536);
  const q=p("b","bloomster",{price_ht:18.5,min_qty:3,qty_step:3});
  const bloomster={...q,tiers:bloomsterTiers("3770034273035",q)};
  assert.deepEqual(tierUnitPrices(bloomster,priceChoices(bloomster)[2]),
    {catalogue:1850,billed:1850,discount:0,effectiveWithGifts:1480});
});
test("VK : le dernier ajout peut déclencher le comparatif, jamais en réassort",()=>{
  const offer=brands[0].implantation;
  const almost=select([12,12,12,12,12]);
  assert.deepEqual(previewImplantationGift(offer,almost,"vk5"),{minimum:12,free:1});
  assert.equal(previewImplantationGift(offer,almost,"vk0"),undefined);
  assert.deepEqual(giftPriceComparison(basket([12,12,12,12,12,12]).groups[0].lines[0]),{delivered:13,withoutGifts:23400,effective:1662});
  assert.equal(giftPriceComparison(basket([12,12,12,12,12,12],true).groups[0].lines[0]),null);
});
