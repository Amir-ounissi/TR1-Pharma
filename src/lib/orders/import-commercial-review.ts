type ImportedLine = {
  productId: string;
  unitPriceHt: number;
  discountRate: number | null;
  freeQuantity: number;
};

type CatalogueProduct = { id: string; wholesale_price_ht: number | string | null };

export function importedPricesNeedReview(
  items: readonly ImportedLine[],
  products: readonly CatalogueProduct[],
): boolean {
  const catalogue = new Map(products.map((product) => [product.id, product.wholesale_price_ht]));

  // The scanned document is not a trusted source of commercial terms. The
  // catalogue contains a reference price, not the negotiated discounts/UG.
  return items.some((item) => {
    const expected = catalogue.get(item.productId);
    if (expected == null || (typeof expected === "string" && expected.trim() === "")) return true;
    const reference = Number(expected);
    return !Number.isFinite(reference) || reference <= 0 ||
      Math.round(reference * 100) !== Math.round(item.unitPriceHt * 100) ||
      (item.discountRate ?? 0) > 0 || item.freeQuantity > 0;
  });
}
