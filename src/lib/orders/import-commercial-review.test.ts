import { describe, expect, it } from "vitest";
import { importedPricesNeedReview } from "./import-commercial-review";

describe("commercial review of mobile document imports", () => {
  const line = { productId: "product", unitPriceHt: 24.55, discountRate: null, freeQuantity: 0 };
  const catalogue = [{ id: "product", wholesale_price_ht: "24.55" }];
  it("allows straight catalogue pricing", () => {
    expect(importedPricesNeedReview([line], catalogue)).toBe(false);
    expect(importedPricesNeedReview([{ ...line, discountRate: 0 }], catalogue)).toBe(false);
  });
  it("requires human review for amounts, discounts, gifted units or unknown reference prices", () => {
    expect(importedPricesNeedReview([{ ...line, unitPriceHt: 24.50 }], catalogue)).toBe(true);
    expect(importedPricesNeedReview([{ ...line, discountRate: 4 }], catalogue)).toBe(true);
    expect(importedPricesNeedReview([{ ...line, freeQuantity: 1 }], catalogue)).toBe(true);
    expect(importedPricesNeedReview([line], [])).toBe(true);
    expect(importedPricesNeedReview([line], [{ id: "product", wholesale_price_ht: null }])).toBe(true);
  });
});
