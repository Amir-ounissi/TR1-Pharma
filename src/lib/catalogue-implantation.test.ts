import { describe, expect, it } from "vitest";
import { availablePlans, completeCart, decimal, simulate } from "./catalogue-implantation";
import { decodeCart } from "./catalogue-tab-cart";
import type { PharmacyProductWithVisuals as Product } from "./catalogue-private-product-visuals";

const input = { rate: "40", weeks: "8", prices: {}, weekly: {} };
function product(id: string, ean: string, price: number): Product {
  return { id, ean, brand_id: "example", brand_name: "Biodance", brand_slug: "biodance", sku: id,
    name: id, description: "", format: "1 unité", category: "Masques", image_url: null, product_detail_href: null,
    vat_rate: 20, min_quantity: 1, quantity_step: 1,
    pricing: { mode: "contractual", tiers: [{ min_quantity: 1, price_ht: price }, { min_quantity: 24, price_ht: price - 1 }] } };
}
const items = [product("a","8809937361718",5), product("b","8809937361725",5)];
const groups = [{ id: "masques", brand_slug: "biodance", name: "Masques", product_ids: ["a","b"], minimum_total_units: 12, quantity_multiple: 4 }];

describe("implantation officinale", () => {
  it("n’affiche que les assortiments intégralement autorisés et commandables", () => {
    expect(availablePlans(items)).toHaveLength(1);
    expect(availablePlans(items.slice(1))).toHaveLength(0);
    expect(availablePlans([...items,items[0]])).toHaveLength(0);
    expect(availablePlans([{ ...items[0], min_quantity: 12 }, items[1]])).toHaveLength(0);
  });
  it("calcule le besoin de rotation, la TVA et la marge sans prédire les ventes", () => {
    const run = simulate(items, groups, { a: 8, b: 4 }, input);
    expect(run.cost).toBe(6000);
    expect(run.lines[0].threshold).toBe(1000);
    expect(run.margin).toBeCloseTo(4000);
    expect(run.left).toBeNull();
    expect(run.units).toBe(12);
    const slower = simulate(items, groups, { a: 8, b: 4 }, { ...input, weekly: { a: "0,5", b: "0" }, prices: { a: "9,00" } });
    expect(slower.left).toBe(4000);
    expect(slower.margin).toBeLessThan(4000);
    expect(decimal("-1")).toBeNull();
  });
  it("mutualise les seuils et bloque les multiples et prévisions incorrects", () => {
    expect(simulate(items, groups, { a: 16, b: 8 }, input).cost).toBe(9600);
    expect(simulate(items, groups, { a: 1, b: 11 }, input).valid).toBe(true);
    expect(simulate(items, groups, { a: 8, b: 5 }, input).valid).toBe(false);
    expect(simulate(items, groups, { a: 8 }, input).margin).toBeNull();
    expect(simulate(items, groups, { a: 12 }, { ...input, weeks: "0" }).valid).toBe(false);
    expect(simulate(items, groups, { a: 12 }, { ...input, weekly: { a: "-2" } }).left).toBeNull();
  });
  it("ne transforme pas une fourchette de prix en marge certaine", () => {
    const p = product("c","",4);
    p.pricing = { mode: "indicative", tiers: [{ min_quantity: 1, price_min_ht: 4, price_max_ht: 5 }] };
    const result = simulate([p], [], { c: 10 }, input);
    expect(result.margin).toBeNull();
    expect(result.cost).toBeNull();
    expect(result.shipping.status).toBe("uncertain");
  });
  it("préserve les quantités existantes et limite le nombre de lignes", () => {
    expect(completeCart({ a: 24, c: 1 }, { a: 8, b: 4 })).toEqual({ a: 24, b: 4, c: 1 });
    const full = Object.fromEntries(Array.from({ length: 40 }, (_,i) => [String(i), 1]));
    expect(completeCart(full, { b: 4 })).toBeNull();
  });
  it("isole les accès temporaires et ignore les références retirées", () => {
    const raw = JSON.stringify({ scope: "one", quantities: { a: 4, b: 5, x: -3, y: 5010, z: 1.5 } });
    expect(decodeCart(raw,"two")).toBeNull();
    expect(decodeCart(raw,"one",new Set(["b","x","y","z"]))?.quantities).toEqual({ b: 5 });
    expect(decodeCart("invalid","one")).toBeNull();
  });
});
