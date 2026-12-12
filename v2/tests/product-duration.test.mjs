import test from "node:test";
import assert from "node:assert/strict";
import {readProductDuration} from "../src/lib/catalogue/product-duration.ts";

test("la durée déclarée par boîte est extraite et séparée du format",()=>{
  assert.deepEqual(readProductDuration("vitalora","60 gélules – 1 à 2 mois"),{format:"60 gélules",duration:{kind:"box",label:"1 à 2 mois"}});
  assert.deepEqual(readProductDuration("bloomster","56 gélules · 4 semaines"),{format:"56 gélules",duration:{kind:"box",label:"4 semaines"}});
  assert.deepEqual(readProductDuration("vitalora","60 gélules – environ 30 jours"),{format:"60 gélules",duration:{kind:"box",label:"environ 30 jours"}});
});
test("la cure n’est nommée que lorsqu’elle est explicitement indiquée",()=>{
  assert.deepEqual(readProductDuration("vitalora","60 gélules — cure de 1 mois"),{format:"60 gélules",duration:{kind:"course",label:"1 mois"}});
  assert.deepEqual(readProductDuration("vitalora","60 gélules – 2 par jour"),{format:"60 gélules – 2 par jour",duration:null});
});
test("ni déduction cachée ni confusion avec la durée après ouverture",()=>{
  assert.deepEqual(readProductDuration("vk-swiss","30 gélules"),{format:"30 gélules",duration:null});
  assert.deepEqual(readProductDuration("mel-uniq","30 ml · 12 mois"),{format:"30 ml · 12 mois",duration:null});
  assert.deepEqual(readProductDuration("vitalora","30 ml – 1 mois après ouverture"),{format:"30 ml – 1 mois après ouverture",duration:null});
});
test("couverture fabricant exacte, sans assimilation à une cure",()=>{
  assert.deepEqual(readProductDuration("vk-swiss","30 gélules","7629999637191"),{format:"30 gélules",duration:{kind:"box",label:"30 jours"}});
  assert.deepEqual(readProductDuration("noto","60 gélules","3770019227558"),{format:"60 gélules",duration:{kind:"box",label:"1 mois"}});
  assert.deepEqual(readProductDuration("bloomster","Spray 15 ml · 105 pulvérisations","3770034273141"),{format:"Spray 15 ml · 105 pulvérisations",duration:{kind:"box",label:"15 semaines"}});
  assert.equal(readProductDuration("vk-swiss","30 gélules","3770019227558").duration,null);
});

test("VK : format conservé et durée masquée sur les trois références contradictoires",()=>{
  for(const ean of ["7629999810969","7629999601949","7629999608559"]){
    assert.deepEqual(readProductDuration("vk-swiss","30 gélules · cure de 30 jours",ean),{format:"30 gélules",duration:null});
  }
});
