import type { PharmacyProductWithVisuals as Product } from "./catalogue-private-product-visuals";
import type { CommercialQuantityGroup as Group } from "./catalogue-commercial";
import type { Quantities } from "./catalogue-tab-cart";
import { isAllowedQuantity, tierForQuantity, type ContractTier, type IndicativeTier } from "./private-catalogue-format";
import { koreanFrancoProgress } from "./catalogue-shipping";

// Public identifiers only. No fallback by name, no price or pharmacy-specific data.
const joseon = "beauty-of-joseon";
const althea = "dr-althea";
const masks = "biodance";
type PickLine = [brand: string, ean: string, quantity: number];
const duo: PickLine[] = [[masks, "8809937361718", 8], [masks, "8809937361725", 4]];
const routine: PickLine[] = [
  [joseon, "8809738314678", 6], [joseon, "8809657114960", 6],
  [joseon, "8809738316146", 6], [joseon, "8809525249565", 6],
];
const cream: PickLine = [althea, "8809447256221", 6];
const proposals: { name: string; rationale: string; lines: PickLine[] }[] = [
  { name: "Beauty of Joseon", rationale: "Un format par geste pour tester une routine courte. Retirez les usages déjà couverts au même prix dans votre rayon.", lines: routine },
  { name: "Dr. Althea", rationale: "Crème et brume 345 pour le rayon des soins apaisants. Si seule la crème est demandée, testez-la seule.", lines: [cream, [althea, "8809447256115", 6]] },
  { name: "Biodance", rationale: "Deux variantes de masques à l’unité. Comparez leur rotation à celle des masques déjà vendus dans votre officine.", lines: duo },
  { name: "Multimarque", rationale: "Test transversal K-Beauty. Vérifiez que les deux crèmes répondent à des attentes distinctes avant de leur réserver deux emplacements.", lines: [...routine.slice(2), cream, ...duo] },
];

export function availablePlans(products: Product[]) {
  return proposals.flatMap(({ name, rationale, lines }) => {
    const quantities: Quantities = {};
    for (const [brand, ean, count] of lines) {
      const match = products.filter(p => p.brand_slug === brand && p.ean === ean);
      if (match.length !== 1 || !isAllowedQuantity(count, match[0].min_quantity, match[0].quantity_step)) return [];
      quantities[match[0].id] = count;
    }
    return [{ name, rationale, quantities }];
  });
}

export function completeCart(cart: Quantities, plan: Quantities) {
  const result = { ...cart };
  for (const [id, count] of Object.entries(plan)) result[id] = Math.max(count, cart[id] ?? 0);
  return Object.values(result).filter(count => count > 0).length <= 40 ? result : null;
}

type Tier = IndicativeTier | ContractTier;
export function exactCents(tier: Tier | null) {
  if (!tier) return null;
  const min = "price_ht" in tier ? tier.price_ht : tier.price_min_ht;
  const max = "price_ht" in tier ? tier.price_ht : tier.price_max_ht;
  if (min == null || max == null || Number(min) !== Number(max) || Number(min) <= 0 || !Number.isFinite(Number(min))) return null;
  return Math.round(Number(min) * 100);
}

export function decimal(value: string) {
  const clean = value.trim().replace(",", ".");
  return /^\d{1,7}([.]\d{1,2})?$/.test(clean) ? Number(clean) : null;
}

type Input = { rate: string; weeks: string; prices: Record<string, string>; weekly: Record<string, string> };
export function simulate(products: Product[], groups: Group[], quantities: Quantities, input: Input) {
  const rate = decimal(input.rate);
  const weeks = decimal(input.weeks);
  const timeline = weeks && Number.isInteger(weeks) && weeks <= 104 ? weeks : null;
  const target = rate !== null && rate <= 95 ? rate : null;
  const selected = products.filter(p => quantities[p.id] > 0);
  const issues: string[] = [];
  if (!timeline || target === null) issues.push("Précisez un taux de 0 à 95 % et un délai de 1 à 104 semaines entières.");
  if (selected.length > 40 || selected.some(p => !isAllowedQuantity(quantities[p.id], p.min_quantity, p.quantity_step))) {
    issues.push("Vérifiez les minimums et les colisages de la sélection.");
  }
  const byProduct = new Map<string, number>();
  for (const group of groups) {
    const rows = selected.filter(p => group.product_ids.includes(p.id));
    if (!rows.length) continue;
    const total = rows.reduce((sum,p) => sum + quantities[p.id], 0);
    if (total < group.minimum_total_units || total % group.quantity_multiple !== 0) {
      issues.push(group.name + " · minimum de " + group.minimum_total_units + " unités au total, par multiples de " + group.quantity_multiple + ".");
    }
    for (const product of rows) byProduct.set(product.id, Math.max(total, group.minimum_total_units));
  }
  const lines = selected.map(product => {
    const id = product.id;
    const qty = quantities[id];
    const vat = Number(product.vat_rate);
    const validVat = product.vat_rate != null && Number.isFinite(vat) && vat >= 0 && vat <= 100;
    const unit = exactCents(tierForQuantity<Tier>(product.pricing.tiers, byProduct.get(id) ?? qty));
    const threshold = unit !== null && validVat && target !== null
      ? Math.ceil(unit * (100 + vat) / (100 - target) - 1e-8) : null;
    const priceValue = input.prices[id]?.trim();
    const localPrice = priceValue ? decimal(priceValue) : null;
    const pv = priceValue ? (localPrice ? Math.round(localPrice * 100) : null) : threshold;
    const revenue = pv !== null && validVat ? pv * qty / (1 + vat / 100) : null;
    const cost = unit === null ? null : unit * qty;
    const margin = cost !== null && revenue !== null ? revenue - cost : null;
    const weeklyValue = input.weekly[id]?.trim();
    const weekly = weeklyValue ? decimal(weeklyValue) : null;
    const left = timeline && weekly !== null && unit !== null ? Math.max(0, qty - timeline * weekly) * unit : null;
    return { product, qty, unit, threshold, pv, revenue, cost, margin, left, invalidForecast: !!weeklyValue && weekly === null };
  });
  const units = lines.reduce((s,l) => s+l.qty,0);
  const valid = units > 0 && !issues.length;
  const cost = units && lines.every(l => l.cost !== null) ? lines.reduce((s,l) => s + (l.cost ?? 0), 0) : null;
  const revenue = valid && lines.every(l => l.revenue !== null) ? lines.reduce((s,l) => s + (l.revenue ?? 0), 0) : null;
  const margin = cost !== null && revenue !== null ? revenue - cost : null;
  const left = valid && lines.every(l => l.left !== null) ? lines.reduce((s,l) => s + (l.left ?? 0), 0) : null;
  const shipping = koreanFrancoProgress(lines.map(l => ({ brandSlug: l.product.brand_slug, quantity: l.qty,
    unitPriceMinCents: l.unit, unitPriceMaxCents: l.unit })));
  return { lines, units, issues, timeline, target, valid, cost, revenue, margin, left, shipping };
}
