import test from "node:test";
import assert from "node:assert/strict";
import {vogItemsForViewer} from "../src/app/(public)/vitrine/vog-protect/vog-items.ts";
import {readFileSync, existsSync} from "node:fs";

const catalogue = "../src/app/(public)/vitrine/vog-protect/";
const rows=[1,2,3,4,5].flatMap(n=>JSON.parse(readFileSync(new URL(catalogue+"catalogue-"+n+".json",import.meta.url),"utf8")));
const items=rows.map(([ref,name,ean,category,family,price,gallery,pcb])=>({
 ref,name,ean,category,family,price,gallery,pcb,slug:ref,photo:null,supplierNotes:"secret",
}));

test("Les 495 articles restent consultables sans prix, paliers ou données d’achat",()=>{
  const visible=vogItemsForViewer(items,false);
  assert.equal(visible.length,495);
  assert.deepEqual(visible.map(p=>p.ref),items.map(p=>p.ref));
  for (const p of visible) assert.deepEqual(Object.keys(p).sort(),["category","ean","family","name","pcb","photo","ref","slug"]);
  const privateRows=vogItemsForViewer(items,true);
  assert.deepEqual(privateRows.map(p=>p.price),items.map(p=>p.price));
  assert.ok(privateRows.some(p=>p.price>0));
});

test("Les deux documents ne sont plus des fichiers statiques publics",()=>{
  for (const doc of ["catalogue-illustre","bareme-ht"]) {
    const file="vog-protect-"+doc+"-decembre-2026.pdf";
    assert.equal(existsSync(new URL("../public/documents/"+file,import.meta.url)),false);
    assert.equal(readFileSync(new URL("../private-documents/"+file,import.meta.url)).subarray(0,5).toString(),"%PDF-");
  }
});
