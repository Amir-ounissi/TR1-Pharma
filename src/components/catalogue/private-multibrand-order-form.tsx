"use client";

import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { saveTabCart } from "@/lib/catalogue-tab-cart";
import { useLinkCart } from "./link-cart";
import { CataloguePackshot } from "@/components/catalogue/catalogue-packshot";
import { OnlineDemandBadge } from "@/components/catalogue/online-demand-badge";
import Link from "next/link";
import { Check, LayoutGrid, List, Minus, Package, Plus, Heart, Search, ShoppingBag, ShoppingCart, SlidersHorizontal, Trash2 } from "lucide-react";
import { savePharmacyCart, sendMultiBrandCatalogueRequest, setCatalogueFavorite } from "@/app/catalogue/actions";
import type { ReorderRequest, SavedCartLine } from "@/lib/catalogue-buyer-workspace";
import type { CatalogProduct } from "@/lib/private-catalogue";
import type { PharmacyProductWithVisuals } from "@/lib/catalogue-private-product-visuals";
import type { CommercialContext, CommercialQuantityGroup } from "@/lib/catalogue-commercial";
import { euroHT, indicativeRange, isAllowedQuantity, tierSavingsCents, nextTierDiscountCents, firstOrderQuantity, steppedOrderQuantity, collectiveTierTopUp, catalogueQuantityPricingLabel } from "@/lib/private-catalogue-format";
import { francoLabel, supplierOrder } from "@/lib/catalogue-supplier-franco";

export type PrivateMultiBrandProduct = PharmacyProductWithVisuals;

type ProductTier = CatalogProduct["pricing"]["tiers"][number];
let lastList: {
  scope: string; query: string; brandFilter: string; categoryFilter: string;
  sort: string; viewMode: "cards" | "list"; y: number;
} | null = null;
const QUICK_QUANTITIES = [6, 12, 18, 24, 48] as const;

function priceRangeForTier(tier: ProductTier | null) {
  if (!tier) return null;
  if ("price_ht" in tier) return { min: Number(tier.price_ht), max: Number(tier.price_ht) };
  return { min: Number(tier.price_min_ht), max: Number(tier.price_max_ht) };
}

function formatPriceRange(min: number, max: number) {
  const low = euroHT(min);
  const high = euroHT(max);
  return low === high ? low : `${low} – ${high}`;
}

function lineTotalHT(range: { min: number; max: number } | null, quantity: number): string | null {
  if (!range || !Number.isSafeInteger(quantity) || quantity < 1) return null;
  return formatPriceRange(
    Math.round(range.min * 100) * quantity / 100,
    Math.round(range.max * 100) * quantity / 100,
  );
}

function findTierForQuantity(tiers: readonly ProductTier[], quantity: number): ProductTier | null {
  if (!Number.isSafeInteger(quantity) || quantity < 1) return null;
  return tiers.reduce<ProductTier | null>(
    (selected, tier) =>
      tier.min_quantity <= quantity && (!selected || tier.min_quantity > selected.min_quantity)
        ? tier : selected,
    null,
  );
}

function nextTierForQuantity(tiers: readonly ProductTier[], quantity: number) {
  return [...tiers].filter((tier) => tier.min_quantity > quantity)
    .sort((a, b) => a.min_quantity - b.min_quantity)[0] ?? null;
}

type TierUpsellOffer = {
  missingUnits: number;
  targetQuantity: number | null;
  nextUnitPrice: string | null;
  currentSavingsCents: number | null;
  nextDiscountCents: number | null;
  orderDeltaCents: number | null;
  grouped: boolean;
  minimumToReach: boolean;
  needsPackingMultiple: boolean;
};

function ProductQuantityControl({
  product,
  quantity,
  maxReferencesReached,
  compact = false,
  tierOffer,
  groupQuantityMultiple,
  onAdd,
  onSubtract,
  onSetQuantity,
}: {
  product: PrivateMultiBrandProduct;
  quantity: number;
  maxReferencesReached: boolean;
  compact?: boolean;
  tierOffer?: TierUpsellOffer | null;
  groupQuantityMultiple?: number;
  onAdd: () => void;
  onSubtract: () => void;
  onSetQuantity: (next: number) => void;
}) {
  // Pas fournisseur de 4 sur le TOTAL : boutons +4/-4, saisie par référence libre.
  const displayStep = groupQuantityMultiple ?? product.quantity_step;
  const firstQuantity = groupQuantityMultiple
    ? Math.max(displayStep, Math.ceil(product.min_quantity / displayStep) * displayStep)
    : firstOrderQuantity(product.min_quantity, product.quantity_step);
  const invalid = quantity > 0 && !isAllowedQuantity(quantity, product.min_quantity, product.quantity_step);
  const presets = displayStep === 6
    ? QUICK_QUANTITIES.filter((preset) => preset >= firstQuantity)
    : displayStep === 4 ? [4, 8, 12, 16, 24, 48].filter((n) => n >= firstQuantity)
    : [0, 1, 2, 3, 7].map((n) => firstQuantity + n * displayStep)
        .filter((n) => n >= firstQuantity && n <= 5000);
  return (
    <>
      <div className={`flex flex-wrap items-start gap-2 ${compact ? "justify-end" : "w-full"}`}>
        {quantity === 0 ? (
          <button type="button" onClick={onAdd} disabled={maxReferencesReached}
            className={`shop-primary-action inline-flex min-h-10 items-center justify-center gap-2 px-3 text-xs disabled:cursor-not-allowed disabled:opacity-40 ${compact ? "w-auto min-w-[112px]" : "w-full"}`}>
            <Plus size={15} aria-hidden="true" /> {maxReferencesReached ? "Limite atteinte" : "Ajouter"}
            {!maxReferencesReached && <span className="font-medium opacity-80">· {firstQuantity} u.</span>}
          </button>
        ) : (
          <div className="flex min-h-10 items-center overflow-hidden rounded-lg border border-[#dce3ea]">
            <button type="button" onClick={onSubtract} aria-label={"Diminuer " + product.name}
              className="flex h-10 w-9 items-center justify-center text-[#162a45] hover:bg-[#fff1e6]">
              <Minus size={16} />
            </button>
            <input type="number" inputMode="numeric" name={"quantity_" + product.id}
              min={0} max={5000} step={product.quantity_step} value={quantity}
              aria-label={"Quantité pour " + product.name}
              onChange={(event) => onSetQuantity(event.target.value === "" ? 0 : Number(event.target.value))}
              className="h-10 w-14 border-x border-[#e8ecee] text-center text-sm font-extrabold text-[#0e1d31] outline-none" />
            <button type="button" onClick={onAdd} aria-label={"Augmenter " + product.name}
              disabled={quantity + displayStep > 5000}
              className="flex h-10 w-9 items-center justify-center text-[#162a45] hover:bg-[#fff1e6] disabled:opacity-30">
              <Plus size={16} />
            </button>
          </div>
        )}
        {quantity === 0 ? <input type="hidden" name={"quantity_" + product.id} value="0" /> : null}
        {tierOffer && quantity > 0 ? (
          <div className={`min-w-[160px] flex-1 rounded-lg border border-[#f0dfc6] bg-[#fffaf2] px-3 py-2.5 text-[11px] leading-5 text-[#523b2b] ${compact ? "text-left" : ""}`}>
            {tierOffer.targetQuantity !== null ? (
              <>
                <p className="font-semibold">
                  {tierOffer.minimumToReach ? "Minimum ·" :
                    tierOffer.needsPackingMultiple ? "Colisage ·" :
                    "Prochain palier ·"}
                  {" "}<strong className="text-[#9c4a12]">+{tierOffer.missingUnits} u.</strong>
                </p>
                <p>
                  {tierOffer.grouped ? "Total gamme" : "Total référence"} : {tierOffer.targetQuantity} u.
                  {tierOffer.nextUnitPrice ? <> · <strong>{tierOffer.nextUnitPrice} HT/u.</strong></> : null}
                </p>
              </>
            ) : <p className="font-bold text-[#527156]">Meilleur palier atteint</p>}
            {tierOffer.currentSavingsCents !== null && tierOffer.currentSavingsCents > 0 ? (
              <p className="font-semibold text-[#487255]">Économie sur la ligne · {euroHT(tierOffer.currentSavingsCents / 100)} HT</p>
            ) : null}
            {tierOffer.nextDiscountCents !== null && tierOffer.nextDiscountCents > 0 ? (
              <p className="font-semibold text-[#487255]">
                Remise supplémentaire sur le volume futur{tierOffer.grouped ? " de la gamme" : ""} : {euroHT(tierOffer.nextDiscountCents / 100)} HT
              </p>
            ) : null}
            {tierOffer.orderDeltaCents !== null && (
              <p className="font-bold text-[#142941]">
                Écart panier · {tierOffer.orderDeltaCents > 0 ? "+" : ""}{euroHT(tierOffer.orderDeltaCents / 100)} HT
              </p>
            )}
            {tierOffer.targetQuantity !== null ? (
              <button type="button"
                onClick={() => onSetQuantity(quantity + tierOffer.missingUnits)}
                className="mt-1.5 inline-flex min-h-8 items-center gap-1 rounded-md border border-[#d8a26c] bg-white px-2.5 text-[10px] font-extrabold text-[#8b3f0c] hover:bg-[#ffeddb]"
                aria-label={`Ajouter ${tierOffer.missingUnits} unités de ${product.name} pour atteindre ${tierOffer.targetQuantity} unités`}>
                <Plus size={12} aria-hidden="true" /> Ajouter +{tierOffer.missingUnits} u.
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
      {groupQuantityMultiple ? (
        <p className="mt-1 text-[10px] text-[#62717e]">
          Panachage libre · Total par multiples de {groupQuantityMultiple}
        </p>
      ) : null}
      <div className="mt-2 flex flex-wrap gap-1.5" aria-label={"Quantités rapides pour " + product.name}>
        {presets.map((preset) => (
          <button type="button" key={preset} onClick={() => onSetQuantity(preset)}
            disabled={quantity === 0 && maxReferencesReached} aria-pressed={quantity === preset}
            className={`min-h-9 min-w-9 rounded-md border px-2 text-[10px] font-bold transition disabled:opacity-30 ${quantity === preset ? "border-[#142941] bg-[#142941] text-white" : "border-[#dce3ea] text-[#142941] hover:bg-[#f5eee6]"}`}>
            {preset}
          </button>
        ))}
      </div>
      {invalid ? (
        <p role="alert" className="mt-2 text-[11px] font-bold text-red-700">
          {!Number.isSafeInteger(quantity)
            ? "Quantité entière requise"
            : quantity < product.min_quantity
              ? `Minimum de commande : ${product.min_quantity} unités.`
              : quantity > 5000
                ? "Maximum : 5 000 unités par référence."
                : `Colisage · ${product.quantity_step} unités`}
        </p>
      ) : null}
    </>
  );
}

export function PrivateMultiBrandOrderForm({
  draftScope,
  products,
  initialBrandSlug,
  initialProductId,
  initialCartLines = [],
  initialFavoriteIds = [],
  reorderHistory = [],
  initialReorderId,
  commercialConditions,
  enableAccountFeatures = true,
  requiresRequesterDetails = false,
}: {
  draftScope?: string;
  products: PrivateMultiBrandProduct[];
  initialBrandSlug?: string;
  initialProductId?: string;
  initialCartLines?: SavedCartLine[];
  initialFavoriteIds?: string[];
  reorderHistory?: ReorderRequest[];
  initialReorderId?: string;
  commercialConditions: CommercialContext;
  enableAccountFeatures?: boolean;
  requiresRequesterDetails?: boolean;
}) {
  const [state, action, pending] = useActionState(sendMultiBrandCatalogueRequest, { error: "" });
  const [accountQuantities, setAccountQuantities] = useState<Record<string, number>>(() => {
    const allowed = new Map(products.map((product) => [product.id, product]));
    const restored: Record<string, number> = {};
    for (const line of initialCartLines.slice(0, 40)) {
      const product = allowed.get(line.product_id);
      if (product && Number.isSafeInteger(line.quantity) && line.quantity > 0 && line.quantity <= 5000) {
        const rounded = Math.ceil(line.quantity / product.quantity_step) * product.quantity_step;
        const amount = Math.max(firstOrderQuantity(product.min_quantity, product.quantity_step), rounded);
        if (amount <= 5000) restored[product.id] = amount;
      }
    }
    const restoreRequest = reorderHistory.find((request) => request.id === initialReorderId);
    for (const line of restoreRequest?.items ?? []) {
      const product = allowed.get(line.product_id);
      if (product && Number.isSafeInteger(line.quantity) && line.quantity > 0
        && (restored[product.id] || Object.keys(restored).length < 40)) {
        restored[product.id] = Math.min(
          Math.floor(5000 / product.quantity_step) * product.quantity_step,
          Math.max(firstOrderQuantity(product.min_quantity, product.quantity_step),
            Math.ceil(line.quantity / product.quantity_step) * product.quantity_step),
        );
      }
    }
    const target = allowed.get(initialProductId ?? "");
    if (target && (restored[target.id] || Object.keys(restored).length < 40)) {
      const group = commercialConditions.quantity_groups.find((g) => g.product_ids.includes(target.id));
      const displayStep = group?.quantity_multiple ?? target.quantity_step;
      restored[target.id] = restored[target.id]
        || Math.max(displayStep, Math.ceil(target.min_quantity / displayStep) * displayStep);
    }
    return restored;
  });
  const tabQuantities = useLinkCart(draftScope, products);
  const quantities = tabQuantities ?? accountQuantities;
  const replaceCart = (next: Record<string, number>) => {
    if (draftScope) {
      saveTabCart(draftScope, next);
    } else {
      setSaveStatus("saving");
      setAccountQuantities(next);
    }
  };
  const [query, setQuery] = useState("");
  const [brandFilter, setBrandFilter] = useState(initialBrandSlug ?? "all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [favorites, setFavorites] = useState<Set<string>>(() => new Set(initialFavoriteIds));
  const [favoriteUpdating, setFavoriteUpdating] = useState<Set<string>>(new Set());
  const [favoriteError, setFavoriteError] = useState("");
  const [sort, setSort] = useState("brand");
  const [viewMode, setViewMode] = useState<"cards" | "list">("cards");
  const [saveStatus, setSaveStatus] = useState<"saved" | "saving" | "error">("saved");

  // Filters live in RAM only. Restore the exact position once after a product detour.
  const rememberList = () => {
    if (draftScope) lastList = { scope: draftScope, query, brandFilter, categoryFilter, sort, viewMode, y: window.scrollY };
  };
  useEffect(() => {
    const saved = lastList;
    if (!saved || saved.scope !== draftScope || window.location.hash) return;
    const frame = requestAnimationFrame(() => {
      lastList = null;
      setQuery(saved.query);
      setBrandFilter(saved.brandFilter);
      setCategoryFilter(saved.categoryFilter);
      setSort(saved.sort);
      setViewMode(saved.viewMode);
      requestAnimationFrame(() => window.scrollTo(0, saved.y));
    });
    return () => cancelAnimationFrame(frame);
  }, [draftScope]);

  // Le nombre total d'une collection mutualisée
  // détermine les paliers de toutes ses références.
  const volumeGroups = commercialConditions.quantity_groups;
  const groupByProduct = useMemo(() => {
    const index = new Map<string, CommercialQuantityGroup>();
    for (const group of volumeGroups) {
      for (const productId of group.product_ids) index.set(productId, group);
    }
    return index;
  }, [volumeGroups]);

  const groupTotals = useMemo(() => {
    const totals = new Map<string, number>();
    for (const group of volumeGroups) {
      totals.set(group.id, group.product_ids.reduce(
        (total, id) => total + (quantities[id] ?? 0), 0
      ));
    }
    return totals;
  }, [volumeGroups, quantities]);

  const effectiveTierQuantity = (product: PrivateMultiBrandProduct, quantity: number) => {
    const group = groupByProduct.get(product.id);
    if (!group) return quantity;
    return Math.max(group.minimum_total_units, groupTotals.get(group.id) ?? 0);
  };
  const groupErrors = volumeGroups.flatMap((group) => {
    const total = groupTotals.get(group.id) ?? 0;
    if (!total) return [];
    if (total < group.minimum_total_units) {
      return [`${group.name} : encore ${group.minimum_total_units - total} unité(s) pour atteindre le minimum de ${group.minimum_total_units}.`];
    }
    if (total % group.quantity_multiple !== 0) {
      return [`${group.name} : ${total} masques sélectionnés, le total doit être un multiple de ${group.quantity_multiple}.`];
    }
    return [];
  });
  // Ne pas annoncer une economie acquise si le groupe ne respecte pas son minimum ou son multiple.
  const savingsForProduct = (product: PrivateMultiBrandProduct, quantity: number, tier: ProductTier | null) => {
    const group = groupByProduct.get(product.id);
    if (group) {
      const total = groupTotals.get(group.id) ?? 0;
      if (total < group.minimum_total_units || total % group.quantity_multiple !== 0) return null;
    }
    return tierSavingsCents(product.pricing.tiers, tier, quantity);
  };

  const didMount = useRef(false);

  // Persistance cote serveur entre les pages, appareils et sessions.
  // Debounce pour ne pas declencher un appel reseau a chaque clic +/−.
  useEffect(() => {
    if (!enableAccountFeatures) return;
    if (!didMount.current) {
      didMount.current = true;
      // La reprise depuis un lien d'historique ajoute des lignes au panier initial.
      if (!initialReorderId) return;
    }
    if (pending) return;
    let cancelled = false;
    const timeout = window.setTimeout(async () => {
      const lines = Object.entries(quantities)
        .filter(([, quantity]) => Number.isSafeInteger(quantity) && quantity > 0)
        .map(([product_id, quantity]) => ({ product_id, quantity }));
      const result = await savePharmacyCart(lines);
      if (!cancelled) setSaveStatus(result.saved ? "saved" : "error");
    }, 700);
    return () => { cancelled = true; window.clearTimeout(timeout); };
  }, [quantities, pending, initialReorderId, enableAccountFeatures]);

  const brandOptions = useMemo(() => {
    const unique = new Map<string, string>();
    for (const product of products) unique.set(product.brand_slug, product.brand_name);
    return [...unique.entries()]
      .map(([slug, name]) => ({ slug, name }))
      .sort((a, b) => a.name.localeCompare(b.name, "fr"));
  }, [products]);

  const selected = useMemo(
    () => products.filter((product) => (quantities[product.id] ?? 0) > 0),
    [products, quantities],
  );

  // L'incitation concerne seulement les produits disposant de plusieurs paliers.
  // Sur une gamme mutualisee (Biodance), le seuil et le gain portent sur tout le
  // groupe ; le bouton ajoute les unites a la seule reference choisie.
  const tierOfferForProduct = (product: PrivateMultiBrandProduct, quantity: number): TierUpsellOffer | null => {
    if (!Number.isSafeInteger(quantity) || quantity <= 0 || product.pricing.tiers.length < 2) return null;
    const group = groupByProduct.get(product.id);
    const volume = group ? groupTotals.get(group.id) ?? 0 : quantity;
    const minimum = group ? group.minimum_total_units : product.min_quantity;
    const minimumToReach = volume < minimum;
    const needsPackingMultiple = Boolean(group && volume >= minimum && volume % group.quantity_multiple !== 0);
    const nextTier = nextTierForQuantity(product.pricing.tiers, volume);
    const threshold: number | null = minimumToReach ? minimum : (nextTier?.min_quantity ?? null);
    let target: number | null = threshold;
    let missingUnits = 0;

    // Le prochain palier Biodance de 24 à 40 s'atteint avec +16 masques
    // car le fournisseur impose des multiples de 4 sur le total du groupe.
    if (target === null && needsPackingMultiple && group) {
      target = volume + 1;
    }
    if (target !== null) {
      if (group) {
        const topUp = collectiveTierTopUp(
          volume, target, group.quantity_multiple, quantity,
          product.min_quantity, product.quantity_step,
        );
        target = topUp?.total ?? null;
        missingUnits = topUp?.additional ?? 0;
      } else {
        const step = product.quantity_step;
        missingUnits = Math.ceil(Math.max(1, target - volume) / step) * step;
        target = quantity + missingUnits <= 5000 ? volume + missingUnits : null;
        if (target === null) missingUnits = 0;
      }
    }

    const currentTier = findTierForQuantity(product.pricing.tiers, volume);
    const currentSavingsCents = savingsForProduct(product, quantity, currentTier);
    const nextPrice = target === null ? null :
      priceRangeForTier(findTierForQuantity(product.pricing.tiers, target));
    const extraSavingEligible = target !== null && !minimumToReach && !needsPackingMultiple;
    const relevantProducts = group
      ? selected.filter((line) => group.product_ids.includes(line.id))
      : [product];
    const nextDiscountCents = extraSavingEligible && target !== null
      ? nextTierDiscountCents(relevantProducts.map((line) => ({
          tiers: line.pricing.tiers,
          quantity: quantities[line.id] ?? 0,
          addedQuantity: line.id === product.id ? missingUnits : 0,
        })), volume, target)
      : null;

    return {
      missingUnits,
      targetQuantity: target,
      nextUnitPrice: nextPrice ? formatPriceRange(nextPrice.min, nextPrice.max) : null,
      currentSavingsCents,
      nextDiscountCents,
      orderDeltaCents: nextDiscountCents !== null && currentTier
        ? Math.round((priceRangeForTier(currentTier)?.min ?? 0) * 100) * missingUnits - nextDiscountCents
        : null,
      grouped: Boolean(group),
      minimumToReach,
      needsPackingMultiple,
    };
  };

  const categories = useMemo(
    () => [...new Set(products.map((product) => product.category).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b, "fr")),
    [products],
  );

  const toggleFavorite = async (product: PrivateMultiBrandProduct) => {
    if (!enableAccountFeatures || favoriteUpdating.has(product.id)) return;
    const next = !favorites.has(product.id);
    setFavoriteError("");
    setFavoriteUpdating((previous) => new Set(previous).add(product.id));
    const result = await setCatalogueFavorite(product.id, next);
    if (result.ok) {
      setFavorites((previous) => {
        const updated = new Set(previous);
        if (next) updated.add(product.id);
        else updated.delete(product.id);
        return updated;
      });
    } else {
      setFavoriteError(result.error ?? "Impossible d'enregistrer ce favori.");
    }
    setFavoriteUpdating((previous) => {
      const updated = new Set(previous);
      updated.delete(product.id);
      return updated;
    });
  };

  const visible = useMemo(() => {
    const normalized = (value: string) => value.normalize("NFD")
      .replace(/\p{Diacritic}/gu, "").toLocaleLowerCase("fr");
    const terms = normalized(query.trim()).split(/\s+/).filter(Boolean);
    return products
      .filter((product) => (
        (brandFilter === "all" || product.brand_slug === brandFilter) &&
        (categoryFilter === "all" || product.category === categoryFilter) &&
        (!favoritesOnly || favorites.has(product.id)) &&
        terms.every((term) => normalized([
          product.brand_name, product.name, product.sku, product.ean ?? "",
          product.category, product.description, product.format,
        ].join(" ")).includes(term))
      ))
      .sort((a, b) => sort === "name"
        ? a.name.localeCompare(b.name, "fr")
        : a.brand_name.localeCompare(b.brand_name, "fr") || a.name.localeCompare(b.name, "fr"));
  }, [products, query, brandFilter, categoryFilter, favoritesOnly, favorites, sort]);

  const supplierRows = commercialConditions.suppliers.flatMap((supplier) => {
    const brands = brandOptions.filter(b => supplier.brand_slugs.includes(b.slug));
    if (!brands.length || (brandFilter !== "all" && !brands.some(b => b.slug === brandFilter))) return [];
    return [{ supplier, brands }];
  });
  // Un filtre sur la grille ne modifie ni le panier ni le cumul du fournisseur.
  const shippingLines = selected.map(product => {
    const quantity = quantities[product.id];
    const tier = findTierForQuantity(product.pricing.tiers, effectiveTierQuantity(product, quantity));
    const range = priceRangeForTier(tier);
    const group = groupByProduct.get(product.id);
    const total = group ? groupTotals.get(group.id) ?? 0 : 0;
    return {
      brand: product.brand_slug,
      quantity,
      priceMin: range?.min ?? null,
      priceMax: range?.max ?? null,
      contractual: product.pricing.mode === "contractual" && tier !== null && "price_ht" in tier,
      valid: isAllowedQuantity(quantity, product.min_quantity, product.quantity_step)
        && (!group || (total >= group.minimum_total_units && total % group.quantity_multiple === 0)),
    };
  });
  const supplierSummaries = commercialConditions.suppliers.flatMap(supplier => {
    const summary = supplierOrder(supplier, shippingLines);
    return summary ? [summary] : [];
  });
  const unassigned = brandOptions.filter(b => selected.some(item => item.brand_slug === b.slug)
    && !commercialConditions.suppliers.some(supplier => supplier.brand_slugs.includes(b.slug)));
  const supplierErrors = supplierSummaries.flatMap(({ supplier, missingUnits, missingHt }) => [
    ...(missingUnits > 0 ? [supplier.name + " · Minimum non atteint · " + missingUnits + " u. manquantes"] : []),
    ...(missingHt > 0 ? [supplier.name + " · Minimum non atteint · " + euroHT(missingHt) + " HT manquants"] : []),
  ]);
  const valid = groupErrors.length === 0 && supplierErrors.length === 0 && selected.every((product) =>
    isAllowedQuantity(quantities[product.id], product.min_quantity, product.quantity_step),
  );
  const allContractual = selected.length > 0 && selected.every((product) => {
    const tier = findTierForQuantity(product.pricing.tiers,
      effectiveTierQuantity(product, quantities[product.id]));
    return product.pricing.mode === "contractual" && tier !== null && "price_ht" in tier;
  });

  const priceSummary = useMemo(() => {
    let minCents = 0;
    let maxCents = 0;
    let unpriced = 0;
    let priced = 0;
    let savingsCents = 0;
    for (const product of selected) {
      const quantity = quantities[product.id] ?? 0;
      const tier = findTierForQuantity(product.pricing.tiers,
        effectiveTierQuantity(product, quantity));
      const range = priceRangeForTier(tier);
      if (!range) {
        unpriced += 1;
        continue;
      }
      priced += 1;
      minCents += Math.round(range.min * 100) * quantity;
      maxCents += Math.round(range.max * 100) * quantity;
      savingsCents += savingsForProduct(product, quantity, tier) ?? 0;
    }
    return { minCents, maxCents, unpriced, priced, savingsCents };
  }, [selected, quantities]);

  const selectedByBrand = useMemo(() => {

    const groups = new Map<string, { brandName: string; items: PrivateMultiBrandProduct[] }>();
    for (const product of selected) {
      const group = groups.get(product.brand_slug) ?? {
        brandName: product.brand_name,
        items: [],
      };
      group.items.push(product);
      groups.set(product.brand_slug, group);
    }
    return [...groups.entries()]
      .map(([slug, group]) => ({ slug, ...group }))
      .sort((a, b) => a.brandName.localeCompare(b.brandName, "fr"));
  }, [selected]);

  const quantityTotal = selected.reduce((sum, product) => sum + (quantities[product.id] ?? 0), 0);
  const maxReferencesReached = selected.length >= 40;
  const priceSummaryTitle = selected.length === 0
    ? "Total estimé HT"
    : allContractual ? "Total HT" : "Estimation HT";
  const priceSummaryValue = selected.length === 0
    ? "—"
    : priceSummary.priced > 0
      ? `${formatPriceRange(priceSummary.minCents / 100, priceSummary.maxCents / 100)} HT${priceSummary.unpriced > 0 ? ` + ${priceSummary.unpriced} référence(s) à chiffrer` : ""}`
      : "À chiffrer";

  const setQuantity = (product: PrivateMultiBrandProduct, next: number) => {
    const safeNext = Number.isFinite(next) ? Math.max(0, Math.min(5000, next)) : 0;
    if (safeNext && !quantities[product.id] && maxReferencesReached) return;
    replaceCart({ ...quantities, [product.id]: safeNext });
  };

  const add = (product: PrivateMultiBrandProduct) => {
    const current = quantities[product.id] ?? 0;
    if (current === 0 && selected.length >= 40) return;
    const step = groupByProduct.get(product.id)?.quantity_multiple ?? product.quantity_step;
    setQuantity(product, steppedOrderQuantity(current, Math.max(product.min_quantity, step), step, 1));
  };

  const subtract = (product: PrivateMultiBrandProduct) => {
    const current = quantities[product.id] ?? 0;
    const step = groupByProduct.get(product.id)?.quantity_multiple ?? product.quantity_step;
    setQuantity(product, steppedOrderQuantity(current, Math.max(product.min_quantity, step), step, -1));
  };

  return (
    <form action={action} className="shop-order space-y-5 pb-28 lg:pb-0"
      onSubmit={() => { if (draftScope) saveTabCart(draftScope, quantities, true); }}>
      <header className="shop-order-head space-y-3 pt-3">
        <h2 className="text-xl font-black tracking-tight text-[#142941]">Produits et tarifs</h2>
        {supplierRows.length > 0 && (
          <section aria-label="Franco par fournisseur" className="divide-y divide-[#dce3e8] rounded-xl border border-[#dce3e8] bg-white">
            {supplierRows.map(({supplier, brands}) => (
              <dl key={supplier.id} className="grid grid-cols-2 items-start gap-x-4 gap-y-2 px-4 py-3 text-sm sm:grid-cols-[minmax(8rem,1fr)_minmax(0,3fr)_auto]">
                <div className="min-w-0">
                  <dt className="text-xs text-[#526375]">Fournisseur</dt>
                  <dd className="mt-1 font-bold text-[#13283e]">{supplier.name}</dd>
                </div>
                <div className="order-last col-span-2 min-w-0 sm:order-none sm:col-span-1">
                  <dt className="text-xs text-[#526375]">{brands.length > 1 ? "Marques cumulables" : "Marque"}</dt>
                  <dd className="mt-1">{brands.map(b => b.name).join(" · ")}</dd>
                </div>
                <div className="text-right">
                  <dt className="text-xs text-[#526375]">Franco de port</dt>
                  <dd className="mt-1 font-bold text-[#245c48]">{francoLabel(supplier)}</dd>
                </div>
              </dl>
            ))}
          </section>
        )}
        {enableAccountFeatures && saveStatus === "error" && (
          <p role="alert" className="text-sm font-bold text-red-700">Échec de sauvegarde du panier</p>
        )}
        {initialReorderId && selected.length > 0 && (
          <p role="status" className="text-xs font-semibold text-[#315638]">Réassort repris · Tarifs actualisés</p>
        )}
      </header>

      <div className="shop-filter-fields">
        <label className="flex items-center gap-3 rounded-lg border border-[#e2e7ec] bg-[#faf9f6] px-3">
          <Search size={18} className="shrink-0 text-[#566676]" aria-hidden="true" />
          <span className="sr-only">Rechercher un produit, EAN ou référence</span>
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)}
            placeholder="Produit, marque, EAN, référence…"
            className="min-h-11 w-full bg-transparent text-sm outline-none placeholder:text-[#566676]" />
        </label>
        <label className="flex items-center gap-2 rounded-lg border border-[#e2e7ec] bg-[#faf9f6] px-3">
          <span className="sr-only">Filtrer par marque</span>
          <select className="min-h-11 w-full bg-transparent text-xs font-bold outline-none"
            value={brandFilter} onChange={(event) => setBrandFilter(event.target.value)}>
            <option value="all">Toutes les marques</option>
            {brandOptions.map((brand) => <option key={brand.slug} value={brand.slug}>{brand.name}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-2 rounded-lg border border-[#e2e7ec] bg-[#faf9f6] px-3">
          <span className="sr-only">Filtrer par catégorie</span>
          <select className="min-h-11 w-full bg-transparent text-xs font-bold outline-none"
            value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
            <option value="all">Toutes catégories</option>
            {categories.map((category) => <option key={category} value={category}>{category}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-2 rounded-lg border border-[#e2e7ec] bg-[#faf9f6] px-3">
          <SlidersHorizontal size={16} className="shrink-0 text-[#566676]" aria-hidden="true" />
          <span className="sr-only">Trier les produits</span>
          <select className="min-h-11 w-full bg-transparent text-xs font-bold outline-none"
            value={sort} onChange={(event) => setSort(event.target.value)}>
            <option value="brand">Par marque</option>
            <option value="name">Nom A–Z</option>
          </select>
        </label>
      </div>

      {state.error ? (
        <p role="alert" className="rounded-lg border border-[#e7c8b4] bg-[#fff5ee] p-3 text-xs font-semibold text-[#884c2b]">{state.error}</p>
      ) : null}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#566676]">
            <div>
              <p className="font-semibold">{visible.length} références affichées · {selected.length} sélectionnées · 40 maximum</p>
              {maxReferencesReached && <p className="mt-1 text-[#924418]">Limite atteinte · 40 références</p>}
              <p className="mt-1">Tarifs HT · Conditionnement et paliers selon chaque marque</p>
            </div>
            <div role="group" aria-label="Mode d'affichage des produits"
              className="inline-flex items-center rounded-lg border border-[#dce3ea] bg-white p-1">
              <button type="button" onClick={() => setViewMode("cards")} aria-pressed={viewMode === "cards"}
                className={`inline-flex min-h-9 items-center gap-2 rounded-md px-3 text-xs font-bold transition ${viewMode === "cards" ? "bg-[#0e1d31] text-white shadow-sm" : "text-[#526071] hover:bg-[#f3f5f6]"}`}>
                <LayoutGrid size={15} aria-hidden="true" /> Cartes
              </button>
              <button type="button" onClick={() => setViewMode("list")} aria-pressed={viewMode === "list"}
                className={`inline-flex min-h-9 items-center gap-2 rounded-md px-3 text-xs font-bold transition ${viewMode === "list" ? "bg-[#0e1d31] text-white shadow-sm" : "text-[#526071] hover:bg-[#f3f5f6]"}`}>
                <List size={16} aria-hidden="true" /> Liste
              </button>
            </div>
            {enableAccountFeatures ? (
              <button type="button" onClick={() => setFavoritesOnly((value) => !value)}
                aria-pressed={favoritesOnly}
                className={`inline-flex min-h-9 items-center gap-1.5 rounded-md border px-3 text-xs font-bold ${favoritesOnly ? "border-[#b87043] bg-[#fff1e6] text-[#9c4b18]" : "border-[#dce3ea] bg-white text-[#142941] hover:bg-[#f4f6f6]"}`}>
                <Heart size={14} fill={favoritesOnly ? "currentColor" : "none"} aria-hidden="true" /> Mes favoris
              </button>
            ) : null}
          </div>
          {enableAccountFeatures && favoriteError ? <p role="alert" className="rounded-md bg-[#fff1e6] p-2 text-xs font-bold text-[#8c4212]">{favoriteError}</p> : null}

          <div id="liste-produits" className="space-y-2">
            {viewMode === "cards" ? (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                {visible.map((product) => {
                  const quantity = quantities[product.id] ?? 0;
                  const referenceQuantity = quantity || product.min_quantity;
                  const tier = findTierForQuantity(product.pricing.tiers, effectiveTierQuantity(product, referenceQuantity));
                  const lineTotal = lineTotalHT(priceRangeForTier(tier), quantity);
                  const price = product.pricing.mode === "contractual" && tier && "price_ht" in tier
                    ? euroHT(tier.price_ht) + " HT / unité"
                    : indicativeRange(tier && "price_min_ht" in tier ? tier : null);
                   const quantityPricingLabel = catalogueQuantityPricingLabel(
                     product.min_quantity, product.quantity_step, tier?.min_quantity ?? null,
                     groupByProduct.get(product.id),
                   );

                  return (
                    <article key={product.id}
                      className="group flex min-w-0 flex-col overflow-hidden rounded-xl border border-[#e2e7ec] bg-white transition hover:border-[#cbd5d6] hover:shadow-[0_12px_28px_-24px_rgba(14,29,49,.45)]">
                      <div className="shop-order-picture relative overflow-hidden bg-[#fbfaf8]">
                        <CataloguePackshot src={product.image_url} alt={product.brand_name + " " + product.name} />
                        <span className="absolute left-3 top-3 max-w-[70%] truncate rounded-full border border-white/70 bg-white/90 px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-[.1em] text-[#ad4b08] backdrop-blur">
                          {product.brand_name}
                        </span>
                        {enableAccountFeatures ? (<button type="button" onClick={() => void toggleFavorite(product)}
                          disabled={favoriteUpdating.has(product.id)}
                          aria-pressed={favorites.has(product.id)}
                          aria-label={(favorites.has(product.id) ? "Retirer des favoris : " : "Ajouter aux favoris : ") + product.name}
                          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border border-[#dce3ea] bg-white/95 text-[#a75e2b] shadow-sm hover:bg-[#fff1e6] disabled:opacity-40">
                          <Heart size={17} fill={favorites.has(product.id) ? "currentColor" : "none"} aria-hidden="true" />
                        </button>) : null}
                      </div>

                      <div className="flex flex-1 flex-col p-3.5">
                        <div className="min-h-[100px]">
                          <h3 className="text-sm font-extrabold leading-5 text-[#0e1d31]">{product.name}</h3>
                          <p className="mt-1.5 text-[11px] text-[#566676]">{product.format || "Format non renseigné"}</p>
                          <OnlineDemandBadge ean={product.ean} productId={product.id} />
                          <p className="mt-1 break-all text-[10px] shop-order-ref">
                            Réf. {product.sku}{product.ean ? " · EAN " + product.ean : " · EAN à confirmer"}
                          </p>
                        </div>

                        <div className="mt-3 border-t border-[#edf0f1] pt-3">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-[9px] font-bold uppercase tracking-wide text-[#536474]">
                                {product.pricing.mode === "contractual" ? "Tarif HT" : "Prix indicatif HT"}
                              </p>
                              <p className="shop-order-price mt-1">{price}</p>
                              <p className="mt-1 text-[10px] text-[#566676]">
                                {quantityPricingLabel}
                              </p>
                              {lineTotal ? <p className="mt-1 text-[11px] font-bold text-[#142941]">Total de la ligne · {lineTotal} HT</p> : null}
                            </div>
                            <span className="shrink-0 rounded-md bg-[#f5f6f6] px-2 py-1 text-[9px] font-semibold text-[#566676]">
                              TVA {product.vat_rate} %
                            </span>
                          </div>
                        </div>

                        <div className="mt-auto space-y-3 pt-4">
                          {product.product_detail_href ? (
                            <Link href={product.product_detail_href} onNavigate={rememberList}
                              className="inline-flex min-h-8 items-center text-xs font-bold text-[#142941] underline underline-offset-4 hover:text-[#a14e14]">
                              Fiche produit
                            </Link>
                          ) : null}
                          <ProductQuantityControl
                            product={product}
                            quantity={quantity}
                            maxReferencesReached={maxReferencesReached}
                            tierOffer={tierOfferForProduct(product, quantity)}
                            groupQuantityMultiple={groupByProduct.get(product.id)?.quantity_multiple}
                            onAdd={() => add(product)}
                            onSubtract={() => subtract(product)}
                            onSetQuantity={(next) => setQuantity(product, next)}
                          />
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-2">
                <div className="hidden items-center gap-3 rounded-lg bg-[#f4f5f5] px-4 py-2 text-[9px] font-extrabold uppercase tracking-[.1em] text-[#536474] md:grid md:grid-cols-[64px_minmax(0,1fr)_135px_205px] xl:grid-cols-[64px_minmax(0,1fr)_148px_255px]">
                  <span>Visuel</span>
                  <span>Produit / référence</span>
                  <span>Tarif HT</span>
                  <span className="text-right">Quantité</span>
                </div>
                {visible.map((product) => {
                  const quantity = quantities[product.id] ?? 0;
                  const referenceQuantity = quantity || product.min_quantity;
                  const tier = findTierForQuantity(product.pricing.tiers, effectiveTierQuantity(product, referenceQuantity));
                  const lineTotal = lineTotalHT(priceRangeForTier(tier), quantity);
                  const price = product.pricing.mode === "contractual" && tier && "price_ht" in tier
                    ? euroHT(tier.price_ht) + " HT / unité"
                    : indicativeRange(tier && "price_min_ht" in tier ? tier : null);
                   const quantityPricingLabel = catalogueQuantityPricingLabel(
                     product.min_quantity, product.quantity_step, tier?.min_quantity ?? null,
                     groupByProduct.get(product.id),
                   );

                  return (
                    <article key={product.id}
                      className="grid grid-cols-[64px_minmax(0,1fr)] items-center gap-x-3 gap-y-2 rounded-lg border border-[#e2e7ec] bg-white p-3 transition hover:border-[#cbd5d6] md:grid-cols-[64px_minmax(0,1fr)_135px_205px] xl:grid-cols-[64px_minmax(0,1fr)_148px_255px] md:gap-3 md:px-4">
                      <CataloguePackshot src={product.image_url} alt={product.brand_name + " " + product.name} variant="list" />

                      <div className="min-w-0">
                        <p className="truncate text-[9px] font-extrabold uppercase tracking-[.12em] text-[#ad4b08]">{product.brand_name}</p>
                        <h3 className="mt-0.5 text-xs font-extrabold leading-4 text-[#0e1d31]">{product.name}</h3>
                        <p className="mt-1 text-[10px] leading-4 text-[#566676]">
                          {product.format || "Format non renseigné"} · Réf. {product.sku}
                        </p>
                        <OnlineDemandBadge ean={product.ean} productId={product.id} compact />
                        <p className="break-all text-[9px] leading-4 shop-order-ref">
                          {product.ean ? "EAN " + product.ean + " · " : "EAN à confirmer · "}TVA {product.vat_rate} %
                        </p>
                        {product.product_detail_href ? (
                          <Link href={product.product_detail_href} onNavigate={rememberList}
                            className="mt-1 inline-flex min-h-6 items-center text-[10px] font-bold text-[#142941] underline underline-offset-2 hover:text-[#a14e14]">
                            Fiche produit
                          </Link>
                        ) : null}
                        {enableAccountFeatures ? (
                          <button type="button" onClick={() => void toggleFavorite(product)}
                            disabled={favoriteUpdating.has(product.id)}
                            aria-pressed={favorites.has(product.id)}
                            className="ml-2 inline-flex min-h-7 items-center gap-1 text-[10px] font-bold text-[#9c5927] hover:underline disabled:opacity-40">
                            <Heart size={13} fill={favorites.has(product.id) ? "currentColor" : "none"} aria-hidden="true" />
                            {favorites.has(product.id) ? "Favori" : "Favoris"}
                          </button>
                        ) : null}
                      </div>

                      <div className="col-span-2 flex items-center justify-between gap-3 border-t border-[#edf0f1] pt-2 md:col-span-1 md:block md:border-0 md:pt-0">
                        <div>
                          <p className="text-[9px] font-bold uppercase tracking-wide text-[#536474]">
                            {product.pricing.mode === "contractual" ? "Tarif HT" : "Prix indicatif HT"}
                          </p>
                          <p className="shop-order-price mt-0.5">{price}</p>
                          <p className="mt-0.5 text-[10px] leading-4 text-[#566676]">{quantityPricingLabel}</p>
                          {lineTotal ? <p className="mt-1 text-[10px] font-bold text-[#142941]">Total : {lineTotal} HT</p> : null}
                        </div>
                      </div>

                      <div className="col-span-2 flex min-w-0 items-center justify-end md:col-span-1">
                        <ProductQuantityControl
                          product={product}
                          quantity={quantity}
                          maxReferencesReached={maxReferencesReached}
                          compact
                          tierOffer={tierOfferForProduct(product, quantity)}
                          groupQuantityMultiple={groupByProduct.get(product.id)?.quantity_multiple}
                          onAdd={() => add(product)}
                          onSubtract={() => subtract(product)}
                          onSetQuantity={(next) => setQuantity(product, next)}
                        />
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {selected.filter((product) => !visible.some((item) => item.id === product.id)).map((product) => (
              <input key={product.id} type="hidden" name={"quantity_" + product.id} value={quantities[product.id]} />
            ))}
          </div>

          {!visible.length ? (
            <div className="rounded-xl border border-dashed border-[#dce3ea] bg-white px-5 py-12 text-center">
              <Package size={30} className="mx-auto text-[#b4b8b7]" aria-hidden="true" />
              <p className="mt-3 text-sm font-extrabold">Aucun résultat</p>
              <button type="button" onClick={() => { setQuery(""); setBrandFilter("all"); setCategoryFilter("all"); setFavoritesOnly(false); }}
                className="mt-3 text-xs font-semibold underline">Afficher toutes les références</button>
            </div>
          ) : null}

          {!products.length ? <p className="rounded-lg bg-white p-6 text-sm">Aucune référence disponible</p> : null}
        </div>

        <aside id="panier" aria-label="Panier multimarque" className="scroll-mt-6 overflow-hidden rounded-xl border border-[#e2e7ec] bg-white shadow-[0_16px_35px_-25px_rgba(20,52,40,.3)] lg:sticky lg:top-6">
          <div className="flex items-center gap-3 bg-[#0e1d31] px-5 py-5 text-white">
            <ShoppingBag size={23} aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-black">Mon panier</h2>
              <p className="text-xs text-[#d5dde7]">{selected.length} référence{selected.length > 1 ? "s" : ""} · {quantityTotal} unité{quantityTotal > 1 ? "s" : ""} · {selectedByBrand.length} marque{selectedByBrand.length > 1 ? "s" : ""}</p>
            </div>
            {selected.length ? (
              <button type="button" onClick={() => replaceCart({})}
                className="rounded-lg p-2 text-white/70 hover:bg-white/10 hover:text-white" aria-label="Vider le panier">
                <Trash2 size={18} />
              </button>
            ) : null}
          </div>

          <div className="space-y-4 p-4 sm:p-5">
            {selected.length ? (
              <div className="max-h-[55vh] space-y-4 overflow-auto">
                {selectedByBrand.map((group) => {
                  const firm = group.items.every((product) => {
                    const tier = findTierForQuantity(product.pricing.tiers, effectiveTierQuantity(product, quantities[product.id]));
                    return product.pricing.mode === "contractual" && tier !== null && "price_ht" in tier;
                  });
                  return (
                    <section key={group.slug} className="space-y-2">
                      <div className="flex items-center justify-between gap-2 border-b border-[#e2e7ec] pb-2">
                        <h3 className="text-xs font-extrabold text-[#0e1d31]">{group.brandName}</h3>
                        <span className="text-[9px] font-bold uppercase tracking-wide text-[#ad4b08]">
                          {firm ? "Commande à confirmer" : "Conditions à confirmer"}
                        </span>
                      </div>
                      {group.items.map((product) => {
                        const quantity = quantities[product.id];
                        const tier = findTierForQuantity(product.pricing.tiers,effectiveTierQuantity(product,quantity));
                        const range = priceRangeForTier(tier);
                        const savings = savingsForProduct(product, quantity, tier);
                        return (
                          <div key={product.id} className="border-b border-[#f0f1f1] pb-2 text-xs last:border-0">
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <p className="font-bold text-[#0e1d31]">{product.name}</p>
                                <p className="mt-1 text-[#566676]">{quantity} unité{quantity > 1 ? "s" : ""} · Réf. {product.sku}</p>
                                <p className="mt-1 text-[10px] text-[#566676]">
                                  {range ? formatPriceRange(range.min, range.max) + " HT / unité" : "Tarif à confirmer"}
                                </p>
                                {savings !== null && savings > 0 ? (
                                  <p className="mt-1 text-[10px] font-semibold text-[#54705e]">Économie estimée : {euroHT(savings / 100)} HT</p>
                                ) : null}
                              </div>
                              <strong className="shrink-0 text-right">
                                {lineTotalHT(range, quantity) ? lineTotalHT(range, quantity) + " HT" : "Sur devis"}
                              </strong>
                            </div>
                          </div>
                        );
                      })}
                    </section>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3 py-8 text-center">
                <ShoppingCart size={31} strokeWidth={1.5} className="text-[#b4b8b7]" aria-hidden="true" />
                <p className="text-sm font-bold text-[#566676]">Panier vide</p>
              </div>
            )}

            {selected.length ? (
              <section className="space-y-2 rounded-xl border border-[#dce3ea] bg-[#f9faf9] p-3" aria-label="Conditions commerciales du panier">
                <h3 className="text-xs font-black text-[#142941]">Conditions commerciales</h3>
                {supplierSummaries.map(({supplier, units, min, max, allFirm, threshold, status, missingMin, missingMax, fee, gift}) => (
                  <section key={supplier.id} aria-label={"Livraison · " + supplier.name}
                    className="space-y-2 rounded-lg border border-[#dce3e8] bg-white p-3 text-xs text-[#526375]">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h4 className="font-bold text-[#13283e]">{supplier.name}</h4>
                      <span>{units} u.</span>
                    </div>
                    <dl className="space-y-1.5">
                      <div className="flex flex-wrap justify-between gap-x-2">
                        <dt>{allFirm ? "Sous-total HT net" : "Total estimé HT net"}</dt>
                        <dd className="font-bold text-[#13283e]">{min !== null && max !== null ? formatPriceRange(min / 100, max / 100) : "Sur devis"}</dd>
                      </div>
                      <div className="flex flex-wrap justify-between gap-x-2">
                        <dt>Franco de port</dt>
                        <dd className="font-bold text-[#13283e]">{francoLabel(supplier)}</dd>
                      </div>
                      {supplier.conditions_verified && supplier.minimum_order_units !== null && (
                        <div className="flex flex-wrap justify-between gap-x-2"><dt>Minimum</dt><dd>{supplier.minimum_order_units} u.</dd></div>
                      )}
                      {supplier.conditions_verified && supplier.minimum_order_ht !== null && (
                        <div className="flex flex-wrap justify-between gap-x-2"><dt>Minimum HT</dt><dd>{euroHT(supplier.minimum_order_ht)}</dd></div>
                      )}
                      {fee !== null && <div className="flex flex-wrap justify-between gap-x-2"><dt>Port indicatif HT</dt><dd>{euroHT(fee / 100)}</dd></div>}
                    </dl>
                    {threshold !== null && threshold > 0 && min !== null && status !== "unknown" && (
                      <div className="h-1.5 overflow-hidden rounded-full bg-[#e7ebdf]" role="progressbar"
                        aria-label={"Franco · " + supplier.name} aria-valuemin={0} aria-valuemax={threshold / 100}
                        aria-valuenow={Math.min(threshold, min) / 100}>
                        <div className="h-full rounded-full bg-[#47806a]" style={{ width: Math.min(100, min / threshold * 100) + "%" }} />
                      </div>
                    )}
                    {threshold !== null && <p aria-live="polite" className={status === "reached" ? "font-bold text-[#245c48]" : "font-semibold text-[#88501c]"}>
                      {status === "reached" ? (allFirm ? "Franco atteint" : "Seuil atteint · Estimation")
                        : missingMin !== null && missingMax !== null
                          ? (allFirm ? "Reste avant franco" : "Reste estimé") + " · " + formatPriceRange(missingMin / 100, missingMax / 100) + " HT"
                          : "Éligibilité à confirmer"}
                    </p>}
                    {status === "below" && fee === null && <p>Port à confirmer</p>}
                    {gift && <p>Offre indicative · {gift.free_units} u. offertes{gift.description ? " · " + gift.description : ""}</p>}
                  </section>
                ))}
                {unassigned.map(b => <p key={b.slug} className="text-xs text-[#526375]">{b.name} · Franco à confirmer</p>)}
                {volumeGroups.filter((group) => (groupTotals.get(group.id) ?? 0)>0).map((group) => {
                  const total = groupTotals.get(group.id) ?? 0;
                  const nextTier = [...new Set(group.product_ids.flatMap((productId) =>
                    products.find((product) => product.id===productId)?.pricing.tiers
                      .map((tier) => tier.min_quantity) ?? []
                  ))].filter((threshold) => threshold>total).sort((a,b)=>a-b)[0];
                  return (
                    <div key={group.id} className="text-[11px] leading-5 text-[#586672]">
                      <p className="font-bold">{group.name} : {total} / {group.minimum_total_units} masques minimum</p>
                      <p>Panachage · Multiples de {group.quantity_multiple} masques</p>
                      {nextTier ? <p>Prochain palier · {nextTier} masques ({nextTier-total} supplémentaires).</p> : null}
                    </div>
                  );
                })}
                {[...groupErrors,...supplierErrors].map((message) => (
                  <p key={message} role="alert" className="rounded-md bg-[#fff1e6] p-2 text-[11px] font-bold text-[#8c4212]">{message}</p>
                ))}
              </section>
            ) : null}

            <div className="flex items-start justify-between gap-2 border-t border-[#e2e7ec] pt-4">
              <div>
                <p className="text-xs text-[#566676]">{priceSummaryTitle}</p>
                <p className="mt-1 text-xl font-black text-[#0e1d31]" aria-live="polite">{priceSummaryValue}</p>
                {priceSummary.savingsCents > 0 ? (
                  <p className="mt-1 text-xs font-bold text-[#54705e]" aria-live="polite">Économie estimée · {euroHT(priceSummary.savingsCents / 100)} HT</p>
                ) : null}
              </div>
              <span className="rounded-full bg-[#fff1e6] px-2.5 py-1 text-[10px] font-bold text-[#162a45]">B2B</span>
            </div>

            {requiresRequesterDetails ? (
              <section className="space-y-3 rounded-xl border border-[#dce3ea] bg-[#f9faf9] p-3" aria-label="Coordonnees du demandeur">
                <div>
                  <h3 className="text-sm font-extrabold text-[#142941]">Coordonnées du demandeur</h3>
                </div>
                <label className="block space-y-1.5">
                  <span className="text-xs font-bold text-[#142941]">Nom et prénom</span>
                  <input name="requester_name" required minLength={2} maxLength={120} autoComplete="name"
                    className="w-full rounded-lg border border-[#dce3ea] bg-white px-3 py-2.5 text-sm outline-offset-2"
                    autoCapitalize="words" />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-xs font-bold text-[#142941]">Email professionnel</span>
                  <input name="requester_email" type="email" required maxLength={254} autoComplete="email"
                    className="w-full rounded-lg border border-[#dce3ea] bg-white px-3 py-2.5 text-sm outline-offset-2"
                    placeholder="vous@pharmacie.fr" />
                </label>
              </section>
            ) : null}
            <button type="submit" disabled={pending || !selected.length || !valid}
              className="shop-primary-action inline-flex min-h-12 w-full items-center justify-center gap-2 px-4 text-sm">
              {pending ? "Transmission en cours…" : "Transmettre mes demandes"}
              {!pending && <ShoppingBag size={17} aria-hidden="true" />}
            </button>
            <p className="text-[11px] leading-5 text-[#566676]">
              Une demande par marque · Tarifs et port soumis à confirmation
            </p>
          </div>
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#dce3ea] bg-white/95 px-3 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-[0_-10px_30px_-20px_rgba(14,29,49,.35)] backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-7xl items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[11px] font-extrabold text-[#0e1d31]">
              {selected.length} réf. · {quantityTotal} unité{quantityTotal > 1 ? "s" : ""}
            </p>
            <p className="truncate text-[11px] text-[#566676]">{priceSummaryValue}</p>
            {priceSummary.savingsCents > 0 ? <p className="truncate text-[10px] font-semibold text-[#54705e]">Économie estimée : {euroHT(priceSummary.savingsCents / 100)} HT</p> : null}
          </div>
          <a href="#panier" className="shrink-0 px-2 py-2 text-xs font-bold text-[#0e1d31] underline underline-offset-4">Panier</a>
          <button type="submit" disabled={pending || !selected.length || !valid}
            aria-label="Transmettre mes demandes"
            className="shop-primary-action inline-flex min-h-11 shrink-0 items-center justify-center gap-2 px-4 text-xs">
            {pending ? "Envoi…" : "Transmettre"}
            {!pending && <ShoppingBag size={15} aria-hidden="true" />}
          </button>
        </div>
      </div>
    </form>
  );
}
