import { describe, it, expect } from "vitest";
import type { CommercialSupplier } from "./catalogue-commercial";
import { francoLabel, supplierOrder, type SupplierLine } from "./catalogue-supplier-franco";

const supplier: CommercialSupplier = {
  id: "s1", name: "Fournisseur A", brand_slugs: ["a", "b"], conditions_verified: true,
  minimum_order_units: null, minimum_order_ht: null, shipping_fee_ht: 10,
  free_shipping_from_ht: 250, gift_rules: [],
};
const line = (brand: string, price: number, quantity = 1): SupplierLine => ({
  brand, quantity, priceMin: price, priceMax: price, contractual: true, valid: true,
});

describe("Franco par fournisseur", () => {
  it("cumule uniquement les marques rattachées au même fournisseur, au centime", () => {
    const lines = [line("a", 9.02, 6), line("b", 195.87), line("c", 300)];
    const other = { ...supplier, name:"B", brand_slugs:["c"], free_shipping_from_ht:350 };
    expect(supplierOrder(supplier, lines)).toMatchObject({ min: 24999, missingMin: 1, missingMax: 1, fee: 1000 });
    expect(supplierOrder(other, lines)).toMatchObject({ min: 30000, missingMin: 5000 });
    expect(supplierOrder(supplier, [...lines, line("a",0.01)])).toMatchObject({ status: "reached", fee: null });
    expect(supplierOrder(supplier, [line("c", 500)])).toBeNull();
  });
  it("n’invente aucun montant en l’absence de conditions confirmées", () => {
    const terms = { ...supplier, conditions_verified: false };
    expect(francoLabel(terms)).toBe("À confirmer");
    expect(supplierOrder(terms, [line("a", 800)])).toMatchObject({ status: "unknown", threshold: null, fee: null });
    expect(francoLabel({ ...supplier, free_shipping_from_ht: null })).toBe("À confirmer");
    expect(francoLabel({ ...supplier, free_shipping_from_ht: 0 })).toBe("Sans seuil");
  });
  it("sépare prix estimés, fourchettes et montants incomplets", () => {
    const quote = { ...line("a",220), contractual: false, priceMax: 232 };
    expect(supplierOrder(supplier, [quote])).toMatchObject({ missingMin:1800, missingMax:3000, allFirm:false, fee:null });
    expect(supplierOrder(supplier, [{ ...quote,priceMax:255 }])?.status).toBe("unknown");
    expect(supplierOrder(supplier, [{ ...quote,priceMin:null }])).toMatchObject({ min:null, status:"unknown" });
    expect(supplierOrder(supplier, [{ ...line("b",300), contractual:false }])).toMatchObject({ allFirm:false, status:"reached" });
    expect(supplierOrder(supplier, [{ ...line("b",300), valid:false }])?.status).toBe("unknown");
  });
  it("préserve les minimums et gratuités propres au fournisseur", () => {
    const terms = { ...supplier, minimum_order_units:12, minimum_order_ht:320,
      gift_rules:[{minimum_order_units:12,free_units:1},{minimum_order_units:24,free_units:3}] };
    expect(supplierOrder(terms, [line("a",44,6),line("c",60,12)])).toMatchObject({
      missingHt:56,missingUnits:6,gift:null,status:"unknown",
    });
    expect(supplierOrder(terms,[line("a",20,12),line("b",12,12)])?.gift?.free_units).toBe(3);
  });
});
