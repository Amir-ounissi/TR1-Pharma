import assert from "node:assert/strict";
import {test} from "node:test";
import {pricePilot, quoteLine} from "../src/lib/catalogue/pilot-basket.ts";

const p = {id:"p",brand:"a",name:"Exemple A",retailIncludingTax:1580,taxBps:550,
  tiers:[{paid:3,unitNet:1000,free:0},{paid:6,unitNet:900,free:0},{paid:12,unitNet:800,free:0}]};
const bonus = {id:"q",brand:"b",name:"Exemple B",retailIncludingTax:2320,taxBps:550,
  tiers:[{paid:3,unitNet:1600,free:0},{paid:6,unitNet:1600,free:1},{paid:12,unitNet:1600,free:3}]};
const brands = [{id:"a",name:"A",supplier:"s"},{id:"b",name:"B",supplier:"s"}];
const supplies = [{id:"s",name:"S",freeShipping:{1:2500,2:9500}}];

test("bloque une quantité sous le minimum et n'invente pas de palier intermédiaire", () => {
  const x = pricePilot([p],brands,supplies,{p:1});
  assert.equal(x.invalid,true);
  assert.equal(x.cost,0);
  assert.equal(x.supplierTotals[0].remaining,null);
  assert.equal(quoteLine(p,4).current,null);
});

test("distingue la remise maximale du prochain palier, calcule le surcoût", () => {
  const x = pricePilot([p],brands,supplies,{p:3});
  const line = x.lines[0];
  assert.equal(line.max.savingBps,2000);
  assert.equal(line.next.savingBps,1000);
  assert.equal(x.groups[0].suggestion.extraCost,2400);
  assert.equal(x.groups[0].suggestion.units,3);
  assert.equal(x.supplierTotals[0].reached,true);
});

test("calcule le franco au bon seuil pour un fournisseur commun", () => {
  const x = pricePilot([p,bonus],brands,supplies,{p:3,q:3});
  assert.equal(x.cost,7800);
  assert.equal(x.supplierTotals.length,1);
  assert.equal(x.supplierTotals[0].threshold,9500);
  assert.equal(x.supplierTotals[0].remaining,1700);
});

test("ne cumule jamais les paniers de fournisseurs indépendants", () => {
  const separated = [brands[0],{...brands[1],supplier:"t"}];
  const x = pricePilot([p,bonus],separated,[...supplies,{id:"t",name:"T",freeShipping:{1:6000}}],{p:3,q:3});
  assert.equal(x.supplierTotals.length,2);
  assert.equal(x.supplierTotals[1].amount,4800);
  assert.equal(x.supplierTotals[1].remaining,1200);
});

test("compte les unités gratuites dans la marge, pas dans l'achat", () => {
  const x = pricePilot([p,bonus],brands,supplies,{p:0,q:6});
  assert.equal(x.paid,6);
  assert.equal(x.free,1);
  assert.equal(x.cost,9600);
  assert.equal(x.lines[1].current.delivered,7);
  assert.equal(x.lines[1].current.effectiveUnit,1371);
  assert.equal(x.lines[1].current.savingBps,0);
  assert.ok(x.margin > 0);
});
