"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ArrowUpRight, Check, ChevronLeft, ChevronRight, LockKeyhole, Search, SlidersHorizontal, X } from "lucide-react";
import { publicCatalogueProducts, publicProductImage, publicProductImages, publicProductHref, publicProductKey, type PublicCatalogueProduct } from "@/lib/catalogue-products";
import { shopifyResponsivePhoto } from "@/lib/catalogue-photo-quality";
import { euroHT } from "@/lib/private-catalogue-format";
import { OnlineDemandBadge } from "@/components/catalogue/online-demand-badge";

type DisplayProduct = PublicCatalogueProduct;
type BrandTheme = { bg: string; ink: string; feature: string; detail: string };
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

const themes: Record<string, BrandTheme> = {
  "Beauty of Joseon": { bg: "#f5eee4", ink: "#754c29", feature: "8809657114960", detail: "Sérums, soins et solaires" },
  "Dr. Althea": { bg: "#e7f0ec", ink: "#29594e", feature: "8809447256221", detail: "Crèmes et brumes" },
  "Biodance": { bg: "#f6e9ec", ink: "#85475a", feature: "8809937361718", detail: "Masques et soins du visage" },
};

// Un premier aperçu des assortiments proposés en officine, sans classement de ventes.
const featured = ["8809738316146", "8809447256115", "8809937361725", "8809525249565"];
function highlight(p: DisplayProduct) {
  const index = featured.indexOf(p.ean);
  return index < 0 ? featured.length : index;
}

// Chaque carte utilise exclusivement les vues du format sélectionné.
function ProductThumbnail({ product }: { product: DisplayProduct }) {
  const [unavailable, setUnavailable] = useState<Set<string>>(() => new Set());
  const candidates = publicProductImages(product).slice(0, 3);
  const src = candidates
    .flatMap(url => [shopifyResponsivePhoto(url, 800), url])
    .find(url => !unavailable.has(url));
  if (!src) return <span className="text-sm text-slate-600">Photo indisponible</span>;
  return (
    <Image key={src} src={src} alt={product.brand + " " + product.name + " — " + product.format}
      width={650} height={650} unoptimized
      onError={() => setUnavailable(prev => new Set(prev).add(src))} />
  );
}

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
  const [sort, setSort] = useState("selection");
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
    return matches.sort((a, b) => sort === "selection"
      ? highlight(a) - highlight(b) || a.name.localeCompare(b.name, "fr")
      : sort === "photos"
      ? Number(Boolean(publicProductImage(b))) - Number(Boolean(publicProductImage(a))) || a.name.localeCompare(b.name, "fr")
      : sort === "brand"
      ? a.brand.localeCompare(b.brand, "fr") || a.name.localeCompare(b.name, "fr")
      : a.name.localeCompare(b.name, "fr"));
  }, [catalogueProducts, selectedBrand, query, category, sort]);
  const pageSize = 12;
  const maxPage = Math.max(1, Math.ceil(visible.length / pageSize));
  const shown = visible.slice((Math.min(page, maxPage) - 1) * pageSize, Math.min(page, maxPage) * pageSize);
  const chooseBrand = (name: string) => { setSelectedBrand(name); setCategory("all"); setPage(1); };
  const reset = () => { setQuery(""); chooseBrand("Toutes les marques"); };
  const filtered = selectedBrand !== "Toutes les marques" || category !== "all" || !!query.trim();
  const goToPage = (next: number) => {
    setPage(next);
    document.getElementById("shop-results")?.scrollIntoView({ block: "start" });
  };

  return (
    <section id="produits" aria-labelledby="public-products" className="shop-selection">
      <h2 id="public-products" className="sr-only">{privateMode ? "Commande professionnelle" : "Les marques"}</h2>
      <div className="shop-collections" role="group" aria-label="Choisir une marque">
        {availableBrands.slice(1).map(brand => {
          const look = themes[brand];
          const hero = catalogueProducts.find(p => p.brand === brand && p.ean === look.feature);
          const photo = hero && publicProductImage(hero);
          const active = selectedBrand === brand;
          return (
            <button type="button" key={brand} onClick={() => chooseBrand(active ? "Toutes les marques" : brand)}
              aria-label={brand} aria-pressed={active} style={{ backgroundColor: look.bg, color: look.ink }}>
              <span className="collection-copy">
                <strong>{brand}</strong>
                <span className="collection-detail">{look.detail}</span>
                <span className="collection-count">{formatBrandCount(brand)} références
                  {active ? <Check size={16} aria-hidden="true" /> : <ArrowRight size={16} aria-hidden="true" />}
                </span>
              </span>
              {photo && <Image alt="" width={300} height={300} unoptimized loading="eager"
                src={photo.url} onError={e => { e.currentTarget.hidden = true; }} />}
            </button>
          );
        })}
      </div>
      <div className="shop-filters">
        <label className="shop-search">
          <span className="sr-only">Recherche produit</span>
          <Search size={19} aria-hidden="true" />
          <input type="search" value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }}
            placeholder="Rechercher un produit ou un EAN" />
        </label>
        <label>
          <span className="sr-only">Catégorie</span>
          <SlidersHorizontal size={16} aria-hidden="true" />
          <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }}>
            <option value="all">Toutes catégories</option>
            {categories.map((c) => <option value={c} key={c}>{c}</option>)}
          </select>
        </label>
        <label>
          <span className="sr-only">Trier</span>
          <select value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }}>
            <option value="selection">Sélection TR1</option>
            <option value="photos">Photos d’abord</option>
            <option value="name">Nom A–Z</option>
            <option value="brand">Par marque</option>
          </select>
        </label>
      </div>
      <div id="shop-results" className="shop-result-line">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h3>{selectedBrand === "Toutes les marques" ? "Tous les produits" : selectedBrand}</h3>
          <p aria-live="polite">{visible.length} référence{visible.length > 1 ? "s" : ""}</p>
          {filtered && <button type="button" className="shop-reset" onClick={reset}><X size={15} aria-hidden="true"/>Effacer les filtres</button>}
        </div>
        {!privateMode && <Link href="/catalogue/connexion"><LockKeyhole size={15} aria-hidden="true" />Accéder à mes tarifs</Link>}
      </div>
      {shown.length ? (
        <div className="shop-products">
          {shown.map((product) => {
            const look = themes[product.brand];
            const privateProduct = privateMode ? lookupPrivateProduct(product) : null;
            const selectedTier = privateProduct
              ? privateTierForQuantity(privateProduct, privateProduct.min_quantity)
              : null;
            const selectedPrice = privateProduct
              ? privateTierPrice(privateProduct.pricing, selectedTier)
              : null;
            return (
              <article key={publicProductKey(product)} className="shop-tile">
                <Link className="shop-photo" tabIndex={-1} aria-hidden="true" href={privateProduct
                  ? "/catalogue/marques/" + privateProduct.brandSlug + "/fiche/" + publicProductKey(product)
                  : publicProductHref(product)}>
                  <ProductThumbnail product={product} />
                </Link>
                <div className="shop-tile-body">
                  <p className="shop-maker" style={{ color: look?.ink }}>{product.brand}</p>
                  <h4>{product.name}</h4>
                  <p className="shop-format">{product.category}{product.format ? " · " + product.format : ""}</p>
                  <OnlineDemandBadge ean={product.ean} productId={privateProduct?.id} compact />
                  <div className="shop-tile-foot">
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
                            className="inline-flex min-h-9 w-full items-center justify-center gap-2 rounded-lg border border-[#dce3e5] bg-white px-3 text-center text-[11px] font-extrabold text-[#142941] hover:bg-[#f7f8f6]">
                            Fiche produit <ArrowUpRight size={13} aria-hidden="true"/>
                          </Link>
                          <Link href={"/catalogue/marques/" + privateProduct.brandSlug + "?produit=" + privateProduct.id + "#produits"}
                            className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#142941] px-3 text-center text-xs font-extrabold text-white hover:bg-[#1e405f]">
                            Préparer ma commande <ArrowUpRight size={14} aria-hidden="true"/>
                          </Link>
                        </div>
                      </>
                    ) : (
                      <>
                        <p className="shop-ean">{product.ean ? "EAN " + product.ean : "EAN à confirmer"}</p>
                        <Link className="shop-product-link" href={publicProductHref(product)} aria-label={"Fiche produit · " + product.name}>
                          Fiche produit <ArrowUpRight size={16} aria-hidden="true"/>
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
        <div className="rounded-2xl border border-dashed border-[#d8dfe1] bg-white p-10 text-center">
          <p className="font-bold text-[#142941]">Aucun produit ne correspond à cette recherche.</p>
          <button type="button" onClick={reset} className="mt-3 text-xs font-semibold underline">Effacer les filtres</button>
        </div>
      )}

      {maxPage > 1 && (
        <nav aria-label="Pagination des références" className="shop-pagination">
          <span>Page {Math.min(page,maxPage)} / {maxPage}</span>
          <div className="flex gap-2">
            <button type="button" disabled={page === 1} onClick={() => goToPage(Math.max(1, page - 1))}
              className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-[#e2e7ec] px-3 disabled:opacity-30">
              <ChevronLeft size={16}/> Précédent
            </button>
            <button type="button" disabled={page >= maxPage} onClick={() => goToPage(Math.min(maxPage, page + 1))}
              className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-[#e2e7ec] px-3 disabled:opacity-30">
              Suivant <ChevronRight size={16}/>
            </button>
          </div>
        </nav>
      )}
      {privateMode ? (
        <>
          <div className="rounded-xl border border-[#e9e2d6] bg-[#f7f4ee] px-5 py-4 text-xs leading-6 text-[#6d6a64]">
            <p><Check size={15} aria-hidden="true" className="mr-2 inline" />
              Tarifs professionnels indicatifs HT. Les paliers et minimums de commande sont indiqués par référence ; le tarif définitif est confirmé sur devis.</p>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#142941] p-6 text-white sm:p-8">
            <div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#e3a474]">Votre espace pharmacie</p>
              <h3 className="mt-2 text-xl font-black sm:text-2xl">Retrouvez le suivi de vos demandes.</h3>
              <p className="mt-2 max-w-xl text-xs leading-5 text-[#bdcbd7]">Vos tarifs sont réservés à votre officine et restent invisibles depuis le catalogue public.</p>
            </div>
            <Link href="/catalogue/mes-demandes" className="shop-primary-action inline-flex min-h-11 items-center gap-2 px-4 text-sm">
              Mes demandes <ArrowUpRight size={16}/>
            </Link>
          </div>
        </>
      ) : null}
    </section>
  );
}
