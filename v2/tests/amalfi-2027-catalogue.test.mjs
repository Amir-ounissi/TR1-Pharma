import test from "node:test";
import assert from "node:assert/strict";
import {catalogueUniverseFor,profiles} from "../src/app/(public)/vitrine/catalogue-universes.ts";
import {brandTerms,quantityRule} from "../src/lib/catalogue/implantation.ts";
import {brandBenefits} from "../src/lib/catalogue/brand-benefits.ts";
test("Les sept nouvelles marques AMALFI sont dans l'univers K-beauty sans minimum ni RFA inventés",()=>{
  for(const slug of ["abib","anua","arencia","celimax","round-lab","skin1004","sungboon-editor"]){
    assert.equal(catalogueUniverseFor(slug),"beauty");
    assert.equal(profiles[slug].kind,"beauty");
    assert.equal(quantityRule(slug),null);
    assert.match(brandTerms(slug)[1],/à confirmer avant commande/);
    assert.equal(brandBenefits(slug),null);
  }
});
