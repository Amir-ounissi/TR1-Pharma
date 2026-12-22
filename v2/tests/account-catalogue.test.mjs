import test from "node:test";
import assert from "node:assert/strict";
import {registerHooks} from "node:module";
const resolver=registerHooks({resolve(id,context,next){
 return next(id==="./officine-cart"?id+".ts":id,context);
}});
const {summary,requestBody,validQty}=await import("../src/lib/catalogue/account-cart.ts");
resolver.deregister();
import {amalfiFreight} from "../src/lib/catalogue/supplier-freight.ts";

const item=(id,slug,price,step=1)=>({id,name:slug,sku:id,slug,brand:slug,canQuote:true,min:step,step,
 price:price?{id,name:slug,brand_slug:slug,min_qty:step,qty_step:step,price_ht:price,tiers:[]}:null});
const priced=item("a","biodance",10,6),quote=item("b","vk-swiss",null),notAvailable={...item("c","noto",null),canQuote:false};
const data={brands:[{name:"Biodance",slug:"biodance"},{name:"VK Swiss",slug:"vk-swiss",installed:true},{name:"Noto",slug:"noto"}],items:[priced,quote,notAvailable],freight:[amalfiFreight]};
test("Le total et le franco excluent les lignes sur devis",()=>{
 const mixed=summary(data,{a:6,b:10});
 assert.equal(mixed.invalid,false);assert.equal(mixed.pending,1);
 assert.equal(mixed.cart.amount,6000);assert.equal(mixed.cart.shipping[0].left,19000);
 const body=requestBody(data,mixed,"");
 assert.match(body,/Réassort/);assert.match(body,/Implantation/);assert.match(body,/à chiffrer/);
});
test("Les quantités hors colis, les références inconnues et les fiches bloquées sont refusées",()=>{
 for(const bad of [{a:7},{a:0},{a:-1},{b:1.5},{b:5001},{c:1},{absent:1}])assert(summary(data,bad).invalid);
 assert(validQty(priced,12));
});
test("Un tarif modifié ou retiré impose une nouvelle confirmation",()=>{
 const original=summary(data,{a:6});
 for(const price of [null,11])assert.notEqual(original.review,summary({...data,items:[item("a","biodance",price,6)]},{a:6}).review);
});
