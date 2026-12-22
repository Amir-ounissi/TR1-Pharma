import type { CommercialSupplier } from "./catalogue-commercial";
import { euroHT } from "./private-catalogue-format";

export type SupplierLine = {
  brand: string;
  quantity: number;
  priceMin: number | null;
  priceMax: number | null;
  contractual: boolean;
  valid: boolean;
};

function cents(value: number | null) {
  return value !== null && Number.isFinite(value) && value >= 0 ? Math.round(value * 100) : null;
}

export function francoThreshold(supplier: CommercialSupplier) {
  return supplier.conditions_verified ? cents(supplier.free_shipping_from_ht) : null;
}

export function francoLabel(supplier: CommercialSupplier) {
  const threshold = francoThreshold(supplier);
  if (threshold === null) return "À confirmer";
  return threshold === 0 ? "Sans seuil" : euroHT(threshold / 100).replace(/,00(?=\s*€)/, "") + " HT net";
}

/** Les lignes sont déjà remisées au palier applicable à chaque référence ou groupe. */
export function supplierOrder(supplier: CommercialSupplier, lines: SupplierLine[]) {
  const items = lines.filter(l => supplier.brand_slugs.includes(l.brand) && l.quantity > 0);
  if (!items.length) return null;
  const units = items.reduce((sum, line) => sum + line.quantity, 0);
  let min = 0;
  let max = 0;
  let allPriced = true;
  for (const item of items) {
    const low = cents(item.priceMin);
    const high = cents(item.priceMax);
    if (low === null || high === null || low > high || !Number.isSafeInteger(item.quantity)) {
      allPriced = false;
      continue;
    }
    min += low * item.quantity;
    max += high * item.quantity;
  }

  const allFirm = allPriced && items.every(i => i.contractual) && min === max;
  const verified = supplier.conditions_verified;
  const minimum = verified ? cents(supplier.minimum_order_ht) : null;
  const missingUnits = verified && supplier.minimum_order_units
    ? Math.max(0, supplier.minimum_order_units - units) : 0;
  const missingHt = minimum !== null && allFirm ? Math.max(0, minimum - max) / 100 : 0;
  const gift = [...(verified ? supplier.gift_rules : [])]
    .filter(rule => units >= rule.minimum_order_units)
    .sort((a,b) => b.minimum_order_units - a.minimum_order_units)[0] ?? null;
  const threshold = francoThreshold(supplier);
  const eligible = allPriced && items.every(item => item.valid) && !missingUnits && !missingHt;
  const status = !eligible || threshold === null ? "unknown"
    : min >= threshold ? "reached" : max < threshold ? "below" : "unknown";
  return {
    supplier, units, allFirm, gift, missingUnits, missingHt, status, threshold,
    min: allPriced ? min : null, max: allPriced ? max : null,
    missingMin: status === "below" && threshold !== null ? threshold - max : null,
    missingMax: status === "below" && threshold !== null ? threshold - min : null,
    fee: verified && allFirm && eligible && (status === "below" || threshold === null)
      ? cents(supplier.shipping_fee_ht) : null,
  };
}
