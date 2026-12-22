import test from "node:test";
import assert from "node:assert/strict";
import {guidedCart} from "../src/lib/catalogue/officine-cart.ts";
import {amalfiFreight} from "../src/lib/catalogue/supplier-freight.ts";
import {isValidEan13} from "../src/lib/ean13.ts";
import {publicCatalogueUrl,makePublicCatalogueShareUrl} from "../src/lib/public-catalogue-links.ts";

const brands = ["biodance", "dr-althea", "beauty-of-joseon", "medicube"].map(slug => ({slug,name:slug}));
const products = brands.map(({slug},i) => ({
  id:slug, brand_slug:slug, min_qty:1, qty_step:1, price_ht:[125,124.99,0.01,300][i],
  name:slug, tiers:i===0?[{min_qty:2,price_ht:120}]:[]
}));
const freight = (selection) => guidedCart(products,brands,selection,[amalfiFreight]).shipping;
test("Liens de partage vers TR1 Pro et EAN conservés",()=>{
  assert.equal(publicCatalogueUrl, "https://pro.tr1pharma.com/vitrine");
  assert.equal(makePublicCatalogueShareUrl("a".repeat(64)),publicCatalogueUrl+"?lien="+"a".repeat(64));
  assert.equal(isValidEan13("8809891184316"),true);
  assert.equal(isValidEan13("8809891184310"),false);
});
test("Franco HT net AMALFI à une, deux et trois marques",()=>{
  const [a] = freight({biodance:2});
  assert.equal(a.name,"AMALFI");
  assert.equal(a.amount,24000);
  assert.equal(a.left,1000);
  const two={biodance:1,"dr-althea":1,medicube:1};
  const [b,other] = freight(two);
  assert.equal(b.amount,24999);
  assert.equal(b.left,1);
  assert.equal(other.amount,30000);
  assert.equal(other.threshold,null);
  const [c] = freight({...two,"beauty-of-joseon":1});
  assert.equal(c.amount,25000);
  assert.equal(c.left,0);
  assert.equal(freight({medicube:1}).some(row=>row.name==="AMALFI"),false);
  assert.equal(freight({biodance:1.5})[0].left,null);
});
