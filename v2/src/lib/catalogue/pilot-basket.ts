export type PilotTier = { paid: number; unitNet: number; free: number };
export type PilotProduct = { id: string; brand: string; name: string; retailIncludingTax: number; taxBps: number; tiers: PilotTier[] };
export type PilotBrand = { id: string; name: string; supplier: string };
export type PilotSupplier = { id: string; name: string; freeShipping: Record<string, number>; shippingFee?: number };
export type Selection = Record<string, number>;

export function quoteLine(product: PilotProduct, quantity: number) {
  const minimum = product.tiers[0].paid;
  const tier = Number.isSafeInteger(quantity) ? product.tiers.find(row => row.paid === quantity) : undefined;
  const error = quantity === 0 || tier ? null : quantity < minimum
    ? "Minimum : " + minimum + " unités sur cette référence."
    : "Quantité non documentée. Choisissez un palier dans « Voir tous les paliers ».";
  const next = product.tiers.find(row => row.paid > quantity);
  const max = product.tiers.at(-1)!;
  const option = (row: PilotTier) => {
    const cost = row.paid * row.unitNet;
    const delivered = row.paid + row.free;
    const revenue = Math.round(delivered * product.retailIncludingTax * 10000 / (10000 + product.taxBps));
    return { ...row, delivered, cost, revenue, margin: revenue - cost, savingBps: Math.round(10000 * (1 - row.unitNet / product.tiers[0].unitNet)), effectiveUnit: Math.round(cost / delivered) };
  };
  return {
    product, quantity, error, minimum,
    current: tier ? option(tier) : null,
    next: next ? option(next) : null,
    max: option(max),
    options: product.tiers.map(option),
  };
}

export function pricePilot(products: PilotProduct[], brands: PilotBrand[], suppliers: PilotSupplier[], selection: Selection) {
  const lines = products.map(product => quoteLine(product, selection[product.id] ?? 0));
  const groups = brands.map(brand => {
    const selected = lines.filter(line => line.product.brand === brand.id && line.quantity !== 0);
    const valid = selected.filter(line => line.current);
    const sum = (field: "cost" | "revenue" | "margin" | "free" | "paid") => valid.reduce((total, line) => total + line.current![field], 0);
    const suggestions = valid.flatMap(line => {
      const current = line.current!;
      const next = line.next;
      if (!next || next.effectiveUnit >= current.effectiveUnit || next.margin <= current.margin) return [];
      return [{
        product: line.product,
        units: next.paid - current.paid,
        extraCost: next.cost - current.cost,
        extraMargin: next.margin - current.margin,
        next,
      }];
    }).sort((a, b) => a.extraCost - b.extraCost || b.extraMargin - a.extraMargin);
    return {
      ...brand, selected, valid, invalid: selected.some(line => line.error),
      referenceCount: selected.length,
      cost: sum("cost"), margin: sum("margin"), revenue: sum("revenue"), free: sum("free"), paid: sum("paid"),
      suggestion: suggestions[0] ?? null,
    };
  });
  const supplierTotals = suppliers.flatMap(supplier => {
    const selected = groups.filter(group => group.supplier === supplier.id && group.referenceCount > 0);
    if (!selected.length) return [];
    const amount = selected.reduce((total, group) => total + group.cost, 0);
    const invalid = selected.some(group => group.invalid);
    const threshold = supplier.freeShipping[String(selected.length)] ?? null;
    const remaining = invalid || threshold === null ? null : Math.max(0, threshold - amount);
    return [{
      ...supplier, amount, invalid, threshold, remaining, reached: remaining === 0,
      brands: selected.map(group => group.name),
    }];
  });
  return {
    lines, groups, supplierTotals, invalid: groups.some(group => group.invalid),
    cost: groups.reduce((total, group) => total + group.cost, 0),
    revenue: groups.reduce((total, group) => total + group.revenue, 0),
    margin: groups.reduce((total, group) => total + group.margin, 0),
    paid: groups.reduce((total, group) => total + group.paid, 0),
    free: groups.reduce((total, group) => total + group.free, 0),
  };
}
