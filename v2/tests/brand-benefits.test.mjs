import test from "node:test";
import assert from "node:assert/strict";
import {brandBenefits,rebateDescription} from "../src/lib/catalogue/brand-benefits.ts";

test("Animation et formation sans promesse de RFA",()=>{
 for(const slug of ["vk-swiss","mayilor","mel-uniq"]){
   assert.deepEqual(brandBenefits(slug),{animation:true,formation:true,rfa:null});
 }
 assert.equal(rebateDescription(null),null);
});
test("RFA Althesia selon le chiffre d’affaires de l’année précédente",()=>{
 for(const slug of ["bloomster","vitalora","noto"]){
   assert.deepEqual(brandBenefits(slug),{animation:true,formation:true,rfa:"althesia"});
 }
 assert.match(rebateDescription("althesia"),/année précédente/);
});
test("RFA K-beauty uniquement sur les deux packs concernés",()=>{
 for(const slug of ["beauty-of-joseon","biodance","cosrx","dr-althea","medicube"]){
   assert.deepEqual(brandBenefits(slug),{animation:true,formation:true,rfa:"pack"});
 }
 assert.match(rebateDescription("pack"),/uniquement.*Performance et Ultra Complet/);
});
test("Pas de badge pour Vog Protect ni pour une marque sans accord",()=>{
 for(const slug of ["vog-protect","other","", "constructor"])assert.equal(brandBenefits(slug),null);
});
