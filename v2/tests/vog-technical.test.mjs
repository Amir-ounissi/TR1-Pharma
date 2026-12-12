import test from "node:test";
import assert from "node:assert/strict";
import {vogTechnicalDetails} from "../src/lib/catalogue/vog-technical.ts";
test("la page fournisseur est résolue par EAN sans révéler un lien tarifaire",()=>{
 const ref=vogTechnicalDetails({ref:"SERUMPHYSIOSTERI1L",ean:"3667373008674",name:"Sérum physiologique 1 L",pcb:12});
 assert.deepEqual(ref,{reference:"SERUMPHYSIOSTERI1L",page:20,dimensions:null,unitsPerPack:12});
 assert.equal(vogTechnicalDetails({ref:"AUTRE",ean:"9999999999999",name:"Sérum physiologique",pcb:null}).page,null);
});
test("seules les dimensions explicites sont extraites",()=>{
 assert.equal(vogTechnicalDetails({ref:"T",ean:"",name:"Coussin 17X45cm",pcb:3}).dimensions,"17 × 45 cm");
 assert.equal(vogTechnicalDetails({ref:"T",ean:"",name:"Lot de 2 x 20 pièces",pcb:3}).dimensions,null);
});
