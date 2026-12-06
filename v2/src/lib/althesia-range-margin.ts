import type { AlthesiaProduct } from "./althesia-showroom";

const supportedBrands = [
  { slug: "vitalora", name: "Vitalora" },
  { slug: "bloomster", name: "Bloomster" },
] as const;

export function hasAlthesiaRangeMargin(slug: string): boolean {
  return supportedBrands.some(brand => brand.slug === slug);
}

export type RangeMargin = {
  slug: string;
  name: string;
  referenceCount: number;
  tiers: { paid: number; free: number; marginPercent: number }[];
};

const tierKey = (paid: number, free: number) => paid + ":" + free;

export function makeAlthesiaRangeMargins(
  products: readonly AlthesiaProduct[],
  selectedBrand = "",
): RangeMargin[] {
  return supportedBrands.flatMap(({ slug, name }) => {
    if (selectedBrand && selectedBrand !== slug) return [];
    const range = products.filter(p => p.brand_slug === slug && p.market_status !== "food_cbd_blocked");
    if (!range.length || new Set(range.map(p => p.id)).size !== range.length) return [];

    const references = range.map(p => {
      const ttc = Number(p.retail_ttc);
      const vat = Number(p.vat_rate);
      const saleUnitHT = p.vat_rate != null && Number.isFinite(vat) && vat >= 0
        && Number.isFinite(ttc) && ttc > 0 ? ttc / (1 + vat / 100) : null;
      const offers = p.offers.filter(o =>
        Number.isSafeInteger(o.paid_quantity) && o.paid_quantity > 0
        && Number.isSafeInteger(o.free_quantity) && o.free_quantity >= 0
        && Number.isFinite(Number(o.price_ht)) && Number(o.price_ht) > 0);
      return { saleUnitHT, offers };
    });
    const tiers: RangeMargin["tiers"] = [];
    const seen = new Set<string>();
    for (const offer of references[0].offers) {
      const { paid_quantity: paid, free_quantity: free } = offer;
      const key = tierKey(paid, free);
      if (seen.has(key)) continue;
      seen.add(key);
      let cost = 0, sales = 0, incomplete = false;
      for (const { saleUnitHT, offers } of references) {
        const matching = offers.filter(o => tierKey(o.paid_quantity, o.free_quantity) === key);
        if (saleUnitHT === null || matching.length !== 1) {
          incomplete = true;
          break;
        }
        cost += Number(matching[0].price_ht) * paid;
        sales += saleUnitHT * (paid + free);
      }
      if (!incomplete && Number.isFinite(sales) && sales > 0 && Number.isFinite(cost)) {
        tiers.push({ paid, free, marginPercent: Math.round(1000 * (1 - cost / sales)) / 10 });
      }
    }
    tiers.sort((a, b) => a.paid - b.paid || a.free - b.free);
    return tiers.length ? [{ slug, name, referenceCount: range.length, tiers }] : [];
  });
}
