import test from "node:test";
import assert from "node:assert/strict";
import {ownerPreviewRate} from "../src/lib/catalogue/owner-preview-rates.ts";
import {readFileSync} from "node:fs";
const base={id:"p",brand_id:"b",price_ht:10,min_qty:6,qty_step:6,vat_rate:20};
test("Aperçu : tarifs indicatifs et priorité identiques au barème commun",()=>{
 const out=ownerPreviewRate(base,[{product_id:"p",min_qty:12,price_ht:8}],[{product_id:"p",paid_quantity:6,purchase_unit_ht:9},{product_id:"p",paid_quantity:24,purchase_unit_ht:7},{product_id:"other",paid_quantity:6,purchase_unit_ht:1}]);
 assert.equal(out.price_ht,9);
 assert.deepEqual(out.tiers,[{min_qty:12,price_ht:8},{min_qty:24,price_ht:8}]);
 assert.equal(ownerPreviewRate(base,[],[]).price_ht,10);
});
test("Aperçu propriétaire : garde serveur, stockage séparé et aucune transmission",()=>{
 const inventory=readFileSync(new URL("../src/lib/catalogue/account-inventory.ts",import.meta.url),"utf8");
 const shop=readFileSync(new URL("../src/app/catalogue/account-shop.tsx",import.meta.url),"utf8");
 const route=readFileSync(new URL("../src/app/catalogue/apercu-admin/page.tsx",import.meta.url),"utf8");
 assert.match(inventory,/ownerPreviewInventory\(\)\{\s*const \{db,user\}=await requireOwner\(\)/);
 assert.match(shop,/if\(preview\)return;[^\n]*\n[^]*?sendQuote\(/);
 assert.match(shop,/tr1-officine-preview-v1-/);
 assert.match(shop,/tr1-officine-preview-favorites-/);
 assert.match(shop,/preview\?<p className=\{s.info\}>Simulation uniquement/);
 assert.match(route,/<AccountShop preview/);
});
