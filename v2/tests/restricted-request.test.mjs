import test from "node:test";
import assert from "node:assert/strict";
import {registerHooks} from "node:module";
import {guidedCart} from "../src/lib/catalogue/officine-cart.ts";
import {restrictedRequestSnapshot,restrictedRequestText} from "../src/lib/catalogue/restricted-request.ts";
const hook=registerHooks({resolve(specifier,context,next){
  return next(specifier==="./officine-cart"&&context.parentURL?.endsWith("/restricted-draft-storage.ts")?specifier+".ts":specifier,context);
}});
const {readRestrictedDraft}=await import("../src/lib/catalogue/restricted-draft-storage.ts");
hook.deregister();

const product={id:"vog:ABC1",brand_slug:"vog-protect",name:"Pilulier de test",ean:"3667373011674",price_ht:2.49,min_qty:6,qty_step:6,tiers:[{min_qty:12,price_ht:1.99},{min_qty:24,price_ht:1.89,free_qty:2}]};
const brands=[{slug:"vog-protect",name:"Vog Protect",vogFreight:true}];
const expiresAt="2027-01-10T00:00:00.000Z";
const now=Date.parse("2026-12-12T00:00:00.000Z");
test("restore only current exact catalogue IDs and quantities; expiry is required",()=>{
  const base={version:1,expiresAt,selection:{"vog:ABC1":12,notOffered:4},reorderBrands:["vk-swiss"]};
  assert.deepEqual(readRestrictedDraft(JSON.stringify(base),[product],brands,expiresAt,now),{...base,selection:{"vog:ABC1":12},reorderBrands:[]});
  assert.equal(readRestrictedDraft(JSON.stringify(base),[product],brands,expiresAt,Date.parse(expiresAt)),null);
  assert.equal(readRestrictedDraft("null",[product],brands,expiresAt,now),null);
  assert.deepEqual(readRestrictedDraft(JSON.stringify({...base,selection:{"vog:ABC1":13}}),[product],brands,expiresAt,now).selection,{});
});
test("copy and request share the same HT snapshot, free items and unknown charges",()=>{
  const s=restrictedRequestSnapshot(guidedCart([product],brands,{"vog:ABC1":24}));
  assert.equal(s.purchaseHtCents,4536);
  assert.equal(s.brands[0].items[0].free,2);
  assert.equal(s.shipping[0].leftHtCents,10464);
  assert.equal(s.shipping[0].feeHtCents,null);
  assert.match(restrictedRequestText(s),/24 × Pilulier de test.*2 unité\(s\) offerte/);
  assert.match(restrictedRequestText(s),/Total achats hors port : 45,36/);
  assert.match(restrictedRequestText(s),/port à confirmer/);
});

test("Permanent links preserve valid drafts and still recheck the catalogue",()=>{
  const base={version:1,expiresAt,selection:{"vog:ABC1":12,notOffered:4},reorderBrands:[]};
  const read=(draft,end,time=now)=>readRestrictedDraft(JSON.stringify(draft),[product],brands,end,time);
  const extended=read(base,"infinity");
  assert.deepEqual(extended,{...base,expiresAt:"infinity",selection:{"vog:ABC1":12}});
  assert.deepEqual(read(extended,"infinity",Date.parse("2050-01-01")),extended);
  assert.equal(read(base,"infinity",Date.parse(expiresAt)),null);
  assert.equal(read(extended,expiresAt),null);
  assert.equal(read(base,"invalid"),null);
});
