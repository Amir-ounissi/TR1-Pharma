import test from "node:test";
import assert from "node:assert/strict";
import {lookupProductComposition} from "../src/lib/catalogue/product-composition.ts";

test("mentions validées uniquement pour le couple marque–EAN",()=>{
  assert.deepEqual(lookupProductComposition("vitalora","3770034273042",{actives:"Ashwagandha KSM-66"}).mentions,["Bio"]);
  assert.deepEqual(lookupProductComposition("bloomster","3770034273035").mentions,["Champignons bio","Gélule végétale"]);
  assert.equal(lookupProductComposition("bloomster","3770034273042"),null);
  assert.equal(lookupProductComposition("vitalora","0000000000000"),null);
});
test("absence de badge déduit du texte, distinction liste INCI et actifs",()=>{
  const text="Sans sucre ajouté ; farine ; extrait de chanvre.";
  assert.deepEqual(lookupProductComposition("marque-inconnue","123",{actives:text}),{actives:text,ingredients:null,mentions:[],source:null});
  const k=lookupProductComposition("medicube","123",{inci:"Water; Glycerin",actives:"Glycerin"});
  assert.equal(k.ingredients,"Water; Glycerin");
  assert.equal(k.actives,"Glycerin");
  assert.equal(lookupProductComposition("medicube","123",{inci:"",actives:"  "}),null);
});
test("sur un libellé contradictoire privilégier la composition vérifiée, pas les anciens chiffres",()=>{
  const result=lookupProductComposition("bloomster","3770019227329",{actives:"Bacopa 250 mg"});
  assert.doesNotMatch(result.actives,/250 mg/);
  const formula=lookupProductComposition("vitalora","3770034273127",{actives:"21 vs 17"});
  assert.doesNotMatch(formula.actives,/21|17/);
});
test("badge allergène sur la formule VK et aucune déduction vegan",()=>{
  const result=lookupProductComposition("vk-swiss","7629999601949",{inci:"Ghee, gélatine de poisson"});
  assert.deepEqual(result.mentions,["Contient du lait et du poisson"]);
  assert.equal(result.ingredients,"Ghee, gélatine de poisson");
});
test("pas de lien de fiche depuis un schéma non autorisé",()=>{
  const result=lookupProductComposition("autre","123",{actives:"Magnésium",editorial_source_url:"javascript:void(0)"});
  assert.equal(result.source,null);
});

test("la déclaration DGAL garde son identité, sans créer une liste d’étiquette",()=>{
  const q=lookupProductComposition("vitalora","3770034273172");
  assert.equal(q.ingredients,null);
  assert.equal(q.declaration.id,"347187");
  assert.deepEqual(q.declaration.actives,["Ubiquinone"]);
  assert.ok(q.declaration.excipients.includes("Farine de noix de coco"));
  assert.equal(lookupProductComposition("bloomster","3770034273172"),null);
  const spray=lookupProductComposition("bloomster","3770034273141");
  assert.equal(spray.declaration.id,"340803");
  assert.ok(spray.declaration.excipients.includes("huile de noix de coco fractionnée"));
});
test("pas de recopie des listes ou dosages de versions contradictoires",()=>{
  const f=lookupProductComposition("bloomster","3770019227329",{inci:"Bacopa 250 mg ; méthylcobalamine",actives:"Bacopa 250 mg"});
  assert.equal(f.ingredients,null);
  assert.equal(f.declaration,undefined);
  assert.match(f.verificationNote,/vitamine B12/);
  assert.doesNotMatch(f.actives,/250|120|cyanocobalamine/);
  const cream=lookupProductComposition("dr-althea","8809447256795",{inci:"Archived list"});
  assert.equal(cream.ingredients,null);
  assert.match(cream.source,/doctoraltheaglobal/);
});
test("les nouvelles listes exactes ne débordent pas sur une autre version",()=>{
  assert.match(lookupProductComposition("mayilor","3770038810014",{inci:"ancienne version"}).ingredients,/ROSA CANINA SEED OIL/);
  assert.match(lookupProductComposition("cosrx","8809416470184").ingredients,/Hippophae Rhamnoides Water/);
  assert.match(lookupProductComposition("beauty-of-joseon","8809738316993").ingredients,/PHASEOLUS ANGULARIS SEED EXTRACT/);
  assert.equal(lookupProductComposition("noto","3770019227305").ingredients,null);
  assert.match(lookupProductComposition("noto","3770019227312").actives,/poudre de riz/);
  assert.equal(lookupProductComposition("noto","3770019227572"),null);
  assert.deepEqual(lookupProductComposition("vog-protect","3587742212016").mentions,["Vegan"]);
  assert.deepEqual(lookupProductComposition("vog-protect","3587742212030").mentions,[]);
});
