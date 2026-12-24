import {test} from 'node:test';
import assert from 'node:assert/strict';
import {quantityRule,maskCodes,basketHints,eligibility,validPick} from '../src/lib/catalogue/implantation.ts';

test('La vitrine distingue consultation et commande',()=>{
 for(const slug of ['mayilor','mel-uniq','vog-protect','inconnu'])assert.equal(quantityRule(slug),null);
 assert.equal(eligibility('noto',null,false),null);
 assert.equal(eligibility('noto',null,undefined),null);
 assert.equal(quantityRule('biodance','8809891184606'),null);
 assert.equal(quantityRule('beauty-of-joseon','8809968132714'),null);
});
test('Les minimums et multiples sont vérifiés',()=>{
 for(const [slug,first,next] of [['beauty-of-joseon',6,12],['dr-althea',6,12],['cosrx',1,2],['vitalora',3,6],['bloomster',3,4],['noto',3,4],['medicube',6,12],['vk-swiss',6,12],['biodance',6,12]]){
  const r=quantityRule(slug);
  assert.ok(validPick(r,first));assert.ok(validPick(r,next));
  for (const n of [0,first-1,2.1,5001,Infinity,NaN])assert.ok(!validPick(r,n));
  if(next>first+1)assert.ok(!validPick(r,first+1));
 }
});
test('VK Swiss vérifie le minimum distinct du pack complet',()=>{
 const vk=Array.from({length:6},(_,i)=>({id:String(i),slug:'vk-swiss',qty:12}));
 assert.equal(basketHints(vk.slice(0,1)).missing,12);
 assert.deepEqual(basketHints(vk.slice(0,2)),{missing:0,missingMasks:0,notes:[]});
 assert.match(basketHints(vk).notes[0],/6 unités offertes/);
});
test('Les quatre masques se cumulent sans compter les soins',()=>{
 const items=maskCodes.map(ean=>({slug:'biodance',ean,qty:3}));
 assert.equal(basketHints(items.slice(0,2)).missingMasks,2);
 assert.equal(basketHints(items).missingMasks,0);
 assert.ok(items.every(i=>validPick(quantityRule(i.slug,i.ean),1)));
 assert.match(basketHints([...items,{slug:'biodance',qty:24,ean:'other'}]).notes[0],/12 masques, palier de 12/);
});
