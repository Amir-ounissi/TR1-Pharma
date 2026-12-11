import test from "node:test";
import assert from "node:assert/strict";
import {prepareCatalogue,refineCatalogue,uniqueCatalogue} from "../src/lib/catalogue/officine-facets.ts";

const vk={id:"1",brandSlug:"vk",brand:"VK SWISS",category:"Micronutrition",ean:"7629999810969",name:"Ashwagandha",cartProduct:{}};
const vio={id:"2",brandSlug:"vitalora",brand:"Vitalora",category:"Micronutrition",ean:"3770034273080",name:"Magnésium",cartProduct:{}};
const vog={id:"vog:cloth",brandSlug:"vog-protect",brand:"Vog Protect",category:"Hygiène",ean:"11332244",name:"Compresse",cartProduct:{}};
const ko={id:"3",brandSlug:"beauty-of-joseon",brand:"Beauty of Joseon",category:"Protection solaire",ean:"8809782555508",name:"Relief Sun",cartProduct:null,composition:{mentions:["Vegan"]}};
const entries=prepareCatalogue(uniqueCatalogue([vk,vio],[vog],[ko]));
const refine=o=>refineCatalogue(entries,{query:"",brands:[],categories:[],orderableOnly:false,...o});

test("une grille contient les marques achetables, Vog et la découverte",()=>{
  assert.deepEqual(refine().items.map(i=>i.id),["1","2","vog:cloth","3"]);
  assert.strictEqual(uniqueCatalogue([vk],[{...vk,cartProduct:null}])[0],vk);
});
test("plusieurs marques ou catégories se combinent avec une intersection entre groupes",()=>{
  assert.deepEqual(refine({brands:["vk","vog-protect"],categories:["hygiene"]}).items,[vog]);
  assert.deepEqual(refine({brands:["vk","vitalora"],categories:["micronutrition","hygiene"]}).items,[vk,vio]);
});
test("la recherche gère accents, EAN, mentions et ignore les rayons",()=>{
  assert.deepEqual(refine({query:"magnesium"}).items,[vio]);
  assert.deepEqual(refine({query:"11332244 vog"}).items,[vog]);
  assert.deepEqual(refine({query:"vegan"}).items,[ko]);
});
test("le filtre ajoutable n’attribue jamais de tarif à une fiche en découverte",()=>{
  assert.deepEqual(refine({orderableOnly:true}).items,[vk,vio,vog]);
  assert.deepEqual(refine({brands:["beauty-of-joseon"],orderableOnly:true}).items,[]);
});
test("compteurs détaillés respectent les groupes complémentaires et ne perdent pas les cases actives",()=>{
  const a=refine({query:"compresse",brands:["vk"],categories:["hygiene"]});
  assert.equal(a.brands.find(i=>i.id==="vk").count,0);
  assert.equal(a.brands.find(i=>i.id==="vog-protect").count,1);
  assert.equal(a.categories.find(i=>i.id==="hygiene").count,0);
});
