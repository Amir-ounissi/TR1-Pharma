"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ChevronLeft, ChevronRight, LockKeyhole, Search, SlidersHorizontal } from "lucide-react";
import { publicCatalogueProducts, publicProductImage, publicProductHref, publicProductKey, type PublicCatalogueProduct } from "@/lib/catalogue-products";
import { euroHT } from "@/lib/private-catalogue-format";
import { OnlineDemandBadge } from "@/components/catalogue/online-demand-badge";

type DisplayProduct = PublicCatalogueProduct;
type PrivateDisplayProduct = {
  id: string;
  brandSlug: string;
  name: string;
  ean: string | null;
  min_quantity: number;
  vat_rate: number;
  pricing:
    | { mode: "indicative"; tiers: { min_quantity: number; price_min_ht: number; price_max_ht: number }[] }
    | { mode: "contractual"; tiers: { min_quantity: number; price_ht: number }[] };
};
const brandSlugs: Record<string, string> = {
  "Beauty of Joseon": "beauty-of-joseon",
  "Dr. Althea": "dr-althea",
  "Biodance": "biodance",
};
const normalizeProductName = (value: string) => value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase("fr").replace(/[^a-z0-9]+/g, " ").trim();
function privateTierForQuantity(product: PrivateDisplayProduct, quantity: number) {
  let selected: PrivateDisplayProduct["pricing"]["tiers"][number] | null = null;
  for (const tier of product.pricing.tiers) {
    if (tier.min_quantity <= quantity && (!selected || tier.min_quantity > selected.min_quantity)) {
      selected = tier;
    }
  }
  return selected;
}
function privateTierPrice(
  pricing: PrivateDisplayProduct["pricing"],
  tier: PrivateDisplayProduct["pricing"]["tiers"][number] | null,
) {
  if (!tier) return "Tarif sur demande";
  if (pricing.mode === "contractual" && "price_ht" in tier) return euroHT(tier.price_ht);
  if (pricing.mode === "indicative" && "price_min_ht" in tier) {
    return tier.price_min_ht === tier.price_max_ht
      ? euroHT(tier.price_min_ht)
      : euroHT(tier.price_min_ht) + " – " + euroHT(tier.price_max_ht);
  }
  return "Tarif sur demande";
}

const allProducts: DisplayProduct[] = publicCatalogueProducts;
const brands = ["Toutes les marques", "Beauty of Joseon", "Dr. Althea", "Biodance"];


export function PublicProductGrid({ privateProducts }: { privateProducts?: PrivateDisplayProduct[] } = {}) {
  const privateMode = privateProducts !== undefined;
  const privateProductMap = useMemo(() => {
    const map = new Map<string, PrivateDisplayProduct>();
    for (const product of privateProducts ?? []) {
      if (product.ean) map.set("ean:" + product.ean, product);
      map.set("name:" + product.brandSlug + ":" + normalizeProductName(product.name), product);
    }
    return map;
  }, [privateProducts]);
  const lookupPrivateProduct = (product: DisplayProduct) => {
    const slug = brandSlugs[product.brand];
    if (!slug) return undefined;
    return (product.ean ? privateProductMap.get("ean:" + product.ean) : undefined)
      ?? privateProductMap.get("name:" + slug + ":" + normalizeProductName(product.name));
  };
  const catalogueProducts = useMemo(() => {
    if (!privateMode) return allProducts;
    return allProducts.filter((product) => {
      const slug = brandSlugs[product.brand];
      if (!slug) return false;
      return Boolean(
        (product.ean ? privateProductMap.get("ean:" + product.ean) : undefined)
        ?? privateProductMap.get("name:" + slug + ":" + normalizeProductName(product.name)),
      );
    });
  }, [privateMode, privateProductMap]);
  const availableBrands = brands.filter((brand, index) =>
    index === 0 || catalogueProducts.some((product) => product.brand === brand),
  );
  const formatBrandCount = (brand: string) => catalogueProducts.filter((product) => product.brand === brand).length;
  const [selectedBrand, setSelectedBrand] = useState("Toutes les marques");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState("photos");
  const [page, setPage] = useState(1);

  const categories = useMemo(
    () => [...new Set(catalogueProducts.filter((p) => selectedBrand === "Toutes les marques" || p.brand === selectedBrand)
      .map((p) => p.category).filter(Boolean))].sort((a, b) => a.localeCompare(b, "fr")),
    [catalogueProducts, selectedBrand],
  );
  const visible = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase("fr");
    const matches = catalogueProducts.filter((p) => (
      (selectedBrand === "Toutes les marques" || p.brand === selectedBrand) &&
      (category === "all" || p.category === category) &&
      [p.brand, p.name, p.category, p.format, p.ean, p.sku ?? ""]
        .some((value) => value.toLocaleLowerCase("fr").includes(needle))
    ));
    return matches.sort((a, b) => sort === "photos"
      ? Number(Boolean(publicProductImage(b))) - Number(Boolean(publicProductImage(a))) || a.name.localeCompare(b.name, "fr")
      : sort === "brand"
      ? a.brand.localeCompare(b.brand, "fr") || a.name.localeCompare(b.name, "fr")
      : a.name.localeCompare(b.name, "fr"));
  }, [catalogueProducts, selectedBrand, query, category, sort]);
  const pageSize = 12;
  const maxPage = Math.max(1, Math.ceil(visible.length / pageSize));
  const shown = visible.slice((Math.min(page, maxPage) - 1) * pageSize, Math.min(page, maxPage) * pageSize);
  const chooseBrand = (name: string) => { setSelectedBrand(name); setCategory("all"); setPage(1); };

  return (
    <section id="produits" aria-labelledby="public-products" className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="public-products" className="text-3xl font-bold tracking-[-.035em] text-[#0e1d31] sm:text-4xl">
            {privateMode ? "Commandez vos références." : "Les références du catalogue"}
          </h2>
          <p className="mt-3 max-w-2xl text-base leading-7 text-[#4b5666]">
            {privateMode
              ? "Recherchez par nom, référence ou EAN. Consultez votre tarif et préparez directement votre réassort."
              : "Parcourez les fiches produits pour découvrir les bénéfices, les actifs, les conseils d’utilisation et les compositions des soins sélectionnés."}
          </p>
        </div>
        <p className="text-sm font-semibold text-[#4b5666]">{catalogueProducts.length} références</p>
      </div>

      <div className="space-y-4 rounded-lg border border-[#dfe3e8] bg-white p-3 sm:p-4">
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {availableBrands.map((b) => (
            <button type="button" key={b} onClick={() => chooseBrand(b)} aria-pressed={selectedBrand === b}
              className={"min-h-11 shrink-0 rounded-md border px-4 text-sm font-semibold transition-colors " +
                (selectedBrand === b ? "border-[#0e1d31] bg-[#0e1d31] text-white" : "border-[#dfe3e8] bg-white text-[#0e1d31] hover:border-[#0e1d31]")}>
              {b}{b === "Toutes les marques" ? "" : <span className="ml-2 font-normal opacity-70">{formatBrandCount(b)}</span>}
            </button>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_195px_145px]">
          <label className="relative block">
            <span className="sr-only">Recherche produit</span>
            <Search size={18} aria-hidden="true" className="absolute left-3.5 top-3 text-[#8c959d]" />
            <input type="search" value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }}
              placeholder="Rechercher une référence ou un EAN…"
              className="h-11 w-full rounded-md border border-[#cfd5dd] bg-white pl-11 pr-3 text-sm focus:border-[#0e1d31]" />
          </label>
          <label className="relative">
            <span className="sr-only">Catégorie</span>
            <SlidersHorizontal size={15} aria-hidden="true" className="pointer-events-none absolute left-3 top-3.5 text-[#8c959d]" />
            <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }}
              className="h-11 w-full rounded-md border border-[#cfd5dd] bg-white pl-9 pr-3 text-sm">
              <option value="all">Toutes catégories</option>
              {categories.map((c) => <option value={c} key={c}>{c}</option>)}
            </select>
          </label>
          <label>
            <span className="sr-only">Trier</span>
            <select value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }}
              className="h-11 w-full rounded-md border border-[#cfd5dd] bg-white px-3 text-sm">
              <option value="photos">Photos d’abord</option><option value="name">Nom A–Z</option><option value="brand">Par marque</option>
            </select>
          </label>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 px-1">
        <div>
          <h3 className="text-xl font-bold text-[#0e1d31]">{selectedBrand === "Toutes les marques" ? "Toutes les références" : selectedBrand}</h3></div>
        <p className="text-sm text-[#4b5666]">{visible.length} produits</p>
      </div>

      {shown.length ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
          {shown.map((product) => {
            const photo = publicProductImage(product);
            const privateProduct = privateMode ? lookupPrivateProduct(product) : null;
            const selectedTier = privateProduct
              ? privateTierForQuantity(privateProduct, privateProduct.min_quantity)
              : null;
            const selectedPrice = privateProduct
              ? privateTierPrice(privateProduct.pricing, selectedTier)
              : null;
            return (
              <article key={product.brand + product.name + product.ean}
                className="flex min-w-0 flex-col overflow-hidden rounded-lg border border-[#dfe3e8] bg-white transition-colors hover:border-[#9aa4b1]">
                <div className="relative flex h-40 items-center justify-center overflow-hidden bg-[#f3f5f8] sm:h-48">
                  {photo ? (
                    <Image src={photo.url} alt={product.brand + " " + product.name + " — " + product.format} width={700} height={700}
                      unoptimized className="h-full w-full object-contain p-4" />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center p-4 text-center text-[#4b5666]">
                      <span className="text-sm font-semibold text-[#0e1d31]">{product.brand}</span>
                      <span className="mt-1 text-xs">Visuel à venir</span>
                    </div>
                  )}
                </div>
                <div className="flex flex-1 flex-col p-3.5 sm:p-4">
                  <p className="text-xs font-semibold text-[#4b5666]">{product.brand}</p>
                  <h4 className="mt-1.5 min-h-12 text-sm font-bold leading-5 text-[#0e1d31] sm:text-[15px]">{product.name}</h4>
                  <p className="mt-1.5 text-xs leading-5 text-[#4b5666]">{product.category}{product.format ? " · " + product.format : ""}</p>
                  <OnlineDemandBadge ean={product.ean} productId={privateProduct?.id} compact />
                  <div className="mt-auto border-t border-[#eef0f0] pt-3">
                    {privateMode && privateProduct ? (
                      <>
                        <p className="text-[11px] font-semibold text-[#64717e]">
                          {privateProduct.pricing.mode === "contractual" ? "Votre tarif HT / unité" : "Tarif professionnel HT / unité"}
                        </p>
                        <p className="mt-1 text-lg font-black tracking-tight text-[#142941]">{selectedPrice}</p>
                        <p className="mt-1 text-[10px] text-[#7b8690]">
                          Minimum {privateProduct.min_quantity} u. · TVA {privateProduct.vat_rate} %
                        </p>
                        {privateProduct.pricing.tiers.length > 1 ? (
                          <details className="mt-2 rounded-lg bg-[#f7f7f5] px-3 py-2">
                            <summary className="cursor-pointer text-[11px] font-bold text-[#31475a]">Voir les paliers fournisseurs</summary>
                            <div className="mt-2 space-y-1.5 border-t border-[#e5e9e9] pt-2">
                              {privateProduct.pricing.tiers.map((tier) => (
                                <div key={tier.min_quantity} className="flex items-center justify-between gap-2 text-[11px] text-[#64717e]">
                                  <span>Dès {tier.min_quantity} unités</span>
                                  <strong className="text-[#142941]">{privateTierPrice(privateProduct.pricing, tier)} HT</strong>
                                </div>
                              ))}
                            </div>
                          </details>
                        ) : null}
                        <p className="mt-2 text-[11px] text-[#8a9299]">{product.ean ? "EAN " + product.ean : ""}</p>
                        <div className="mt-3 grid gap-2">
                          <Link href={"/catalogue/marques/" + privateProduct.brandSlug + "/fiche/" + publicProductKey(product)}
                            className="inline-flex min-h-9 w-full items-center justify-center gap-2 rounded-md border border-[#cfd5dd] bg-white px-3 text-center text-xs font-bold text-[#0e1d31] hover:border-[#0e1d31]">
                            Fiche produit
                          </Link>
                          <Link href={"/catalogue/marques/" + privateProduct.brandSlug + "?produit=" + privateProduct.id + "#produits"}
                            className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-md bg-[#0e1d31] px-3 text-center text-xs font-bold text-white hover:bg-[#162a45]">
                            Préparer ma commande
                          </Link>
                        </div>
                      </>
                    ) : (
                      <>
                        <p className="flex items-center gap-1.5 text-[11px] font-semibold text-[#64717e]">
                          <LockKeyhole size={13} aria-hidden="true" /> Tarifs professionnels non publics
                        </p>
                        <p className="mt-2 text-[11px] text-[#8a9299]">{product.ean ? "EAN " + product.ean : ""}</p>
                        <Link href={publicProductHref(product)}
                          className="mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-md border border-[#cfd5dd] bg-white px-3 text-center text-sm font-semibold text-[#0e1d31] hover:border-[#0e1d31]">
                          Voir la fiche
                        </Link>
                      </>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-[#cfd5dd] bg-white p-10 text-center">
          <p className="font-bold text-[#0e1d31]">Aucun produit ne correspond à cette recherche.</p>
          <p className="mt-2 text-sm text-[#4b5666]">Vous cherchez une référence précise ? Elle n’est peut-être pas encore au catalogue : parlez-en à TR1, on peut la proposer.</p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
            <button type="button" onClick={() => { setQuery(""); setCategory("all"); chooseBrand("Toutes les marques"); }} className="inline-flex min-h-11 items-center rounded-md border border-[#cfd5dd] bg-white px-4 text-sm font-semibold text-[#0e1d31] hover:border-[#0e1d31]">Effacer les filtres</button>
            {!privateMode && <Link href="/catalogue/demander-acces" className="inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4">Demander l’accès au catalogue</Link>}
          </div>
        </div>
      )}

      {maxPage > 1 && (
        <nav aria-label="Pagination des références" className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white px-4 py-3 text-xs font-semibold text-[#5b6772]">
          <span>Page {Math.min(page,maxPage)} / {maxPage}</span>
          <div className="flex gap-2">
            <button type="button" disabled={page === 1} onClick={() => setPage((v) => Math.max(1, v - 1))}
              className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-[#e2e7ec] px-3 disabled:opacity-30">
              <ChevronLeft size={16}/> Précédent
            </button>
            <button type="button" disabled={page >= maxPage} onClick={() => setPage((v) => Math.min(maxPage, v + 1))}
              className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-[#e2e7ec] px-3 disabled:opacity-30">
              Suivant <ChevronRight size={16}/>
            </button>
          </div>
        </nav>
      )}
      {privateMode ? (
        <>
          <div className="text-sm leading-6 text-[#4b5666]">
            <p>Tarifs professionnels indicatifs HT. Les paliers et minimums de commande sont indiqués par référence ; le tarif définitif est confirmé sur devis.</p>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg bg-[#0e1d31] p-6 text-white sm:p-8">
            <div>
              <h3 className="text-xl font-bold sm:text-2xl">Retrouvez le suivi de vos demandes.</h3>
              <p className="mt-2 max-w-xl text-xs leading-5 text-[#bdcbd7]">Vos tarifs sont réservés à votre officine et restent invisibles depuis le catalogue public.</p>
            </div>
            <Link href="/catalogue/mes-demandes" className="shop-primary-action inline-flex min-h-11 items-center gap-2 px-4 text-sm">
              Mes demandes
            </Link>
          </div>
        </>
      ) : (
        <>
          <div className="grid gap-6 rounded-lg bg-[#0e1d31] p-6 text-white sm:p-10 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
            <div>
              <h3 className="text-2xl font-bold tracking-[-.03em] sm:text-3xl">Vous êtes pharmacien ?</h3>
              <p className="mt-3 max-w-xl text-base leading-7 text-[#c6cfdb]">Demandez votre accès : une fois votre officine autorisée, vous voyez vos tarifs et vous pouvez préparer vos commandes. L’accompagnement est sans frais pour la pharmacie.</p>
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <Link href="/catalogue/demander-acces" className="shop-primary-action inline-flex min-h-12 items-center px-5 text-base">Demander l’accès</Link>
              <Link href="/catalogue/connexion" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">J’ai déjà un accès</Link>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
