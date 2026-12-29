"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { ProductImage } from "@/app/(public)/vitrine/product-image";
import { BrandBadges } from "./brand-benefits";
import { BrandHero } from "@/app/(public)/vitrine/brand-visuals";
import { submitPublicCatalogueRequestAction } from "@/app/(public)/vitrine/actions";
import { useFormStatus } from "react-dom";
import { GuidedOfficineCart } from "./guided-officine-cart";
import { cartLine, giftPriceComparison, guidedCart, type FreightGroup } from "@/lib/catalogue/officine-cart";
import { InvitationLogin } from "@/components/auth/invitation-login";
import { getQuantities, read, subscribe, type Quantities } from "@/app/(public)/vitrine/shop-storage";
type SelectionItem={product_id:string;quantity:number|null};
import { ArrowRight, BadgeCheck, Check, ChevronDown, PackageOpen, Search, ShoppingBag, ShieldCheck } from "lucide-react";

type PriceTier = { min_qty: number; price_ht: number | string; free_qty?: number; offerQuantity?: boolean };
type OfferLine = { product_id: string; product_name: string; paid_units: number; free_units: number; line_note: string | null };
type BrandOffer = {
  id: string; title: string; offer_kind: string; summary: string | null;
  min_distinct_references: number | null; min_units_per_reference: number | null;
  free_units_per_reference: number; min_total_paid_units: number | null;
  min_order_ht: number | string | null; fixed_pack_ht: number | string | null;
  discount_pct: number | string | null; offer_conditions: string | null;
  plv_commitment: string | null; training_commitment: string | null;
  shipping_terms: string | null; valid_from: string | null; valid_until: string | null;
  lines: OfferLine[];
};
type BrandTerms = {
  minimum_order_units: number | null; minimum_order_ht: number | string | null;
  shipping_fee_ht: number | string | null; free_shipping_from_ht: number | string | null;
};
type PublicBrand = {
  id: string; name: string; slug: string; catalogue_active: boolean; short_description: string | null;
  catalogue_note: string | null; terms: BrandTerms | null; offers: BrandOffer[];
};
type PublicProduct = {
  view_only?: boolean;
  id: string; brand_id: string; brand: string; brand_slug: string; name: string;
  sku: string; ean: string | null; description: string; format: string | null;
  category: string | null; image_url: string | null; price_ht: number | string;
  vat_rate: number | string; min_qty: number; qty_step: number;
  benefits: string | null; actives: string | null; inci: string | null;
  usage_advice: string | null; precautions: string | null;
  retail_ttc: number | string | null; observed_retail?: {value:number;observedOn:string;sellers:number}|null; tiers: PriceTier[]; commercial_status: string; commercial_note: string;
};
export type PublicCatalogueData = { brands: PublicBrand[]; products: PublicProduct[]; price_preview?: PublicProduct[] };

const money = (value: number | string | null | undefined) =>
  value === null || value === undefined ? "—" :
  Number(value).toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
const unitPrice = (product: PublicProduct, quantity: number) => {
  const tier = [...(product.tiers ?? [])].filter(x => Number(x.min_qty) <= quantity)
    .sort((a,b) => Number(b.min_qty)-Number(a.min_qty))[0];
  return Number(tier?.price_ht ?? product.price_ht);
};
const clampQuantity = (product: PublicProduct, raw: number) => {
  const min = Number(product.min_qty), step = Math.max(1, Number(product.qty_step));
  const value = Number.isFinite(raw) ? Math.max(min, Math.min(5000, raw)) : min;
  return min + Math.floor((value-min)/step)*step;
};

// PAALM 2026 supplier PDF (pp. 3–4, 8–12, 15–17). Exact paid quantities only:
 // no stacking, no simulated gift for an unlisted pack, and never a lower invoice price.
const paalmEligibleSkus = new Set(["PAALM-REF-BANDEAU-DOS","PAALM-EAN-3770032468259","PAALM-EAN-3770032468280","PAALM-EAN-3770032468273","PAALM-EAN-3770032468266","PAALM-EAN-3770032468402","PAALM-EAN-3770032468471","PAALM-EAN-3770032468297","PAALM-EAN-3770032468303","PAALM-EAN-3770032468310","PAALM-EAN-3770032468181","PAALM-EAN-3770032468167","PAALM-EAN-3770032468457","PAALM-EAN-3770032468464","PAALM-EAN-3770032468327","PAALM-EAN-3770032468334","PAALM-EAN-3770032468341","PAALM-EAN-3770032468358","PAALM-EAN-3770032468365","PAALM-EAN-3770032468440","PAALM-EAN-3770032468433","PAALM-EAN-3770032468426","PAALM-EAN-3770032468198","PAALM-EAN-3770032468211","PAALM-EAN-3770032468204","PAALM-EAN-3770032468228","PAALM-EAN-3770032468501","PAALM-EAN-3770032468518","PAALM-EAN-3770032468525","PAALM-EAN-3770032468488","PAALM-EAN-3770032468495","PAALM-EAN-3770032468020","PAALM-EAN-3770032468099","PAALM-EAN-3770032468082","PAALM-EAN-3770032468013","PAALM-EAN-3770032468006","PAALM-EAN-3770032468037","PAALM-EAN-3770032468051","PAALM-EAN-3770032468044","PAALM-EAN-3770032468068","PAALM-EAN-3770032468372","PAALM-EAN-3770032468396","PAALM-EAN-3770032468389","PAALM-REF-TROUSSE"]);
const paalmLipSkus = new Set(["PAALM-EAN-3770032468501","PAALM-EAN-3770032468518","PAALM-EAN-3770032468525","PAALM-EAN-3770032468488","PAALM-EAN-3770032468495"]);
const paalmSchedules = (p:PublicProduct, brands:PublicBrand[]):PublicProduct => {
  if(p.brand_slug !== "paalm" || !paalmEligibleSkus.has(p.sku) || Number(p.price_ht)<=0) return p;
  const lip=paalmLipSkus.has(p.sku);
  const offerId=lip?"2afd484e-746a-4b16-9773-aa0a860c3a5b":"741dccf9-6737-4947-9e72-e7c44f510342";
  const activeOffer=brands.find(b=>b.id===p.brand_id&&b.slug==="paalm")?.offers?.find(o=>o.id===offerId);
  if(!activeOffer) return p;
  const day=new Date().toISOString().slice(0,10);
  if((activeOffer.valid_from&&day<activeOffer.valid_from)||(activeOffer.valid_until&&day>activeOffer.valid_until)) return p;
  const gifts=[[12,1],[24,3],[48,7],...(lip?[]:[[72,12]]),[96,17]];
  // Take the live billed rate; preserve distinct verified price tiers.
  const tiers=[...p.tiers.filter(t=>!gifts.some(([n])=>n===Number(t.min_qty))),
    ...gifts.map(([n,free])=>({min_qty:n,price_ht:unitPrice(p,n),free_qty:free,offerQuantity:true}))].sort((a,b)=>a.min_qty-b.min_qty);
  return {...p,tiers};
};
const paalmGift = (product:PublicProduct, qty:number) => product.brand_slug==="paalm" && product.tiers.some(t=>t.offerQuantity&&t.free_qty) ? giftPriceComparison(cartLine(product,qty)) : null;
const quickMaskCodes = new Set(["8809937361718","8809937361725","8809891184583","8809891184569"]);
const quickQuantityValid = (product: PublicProduct, quantity: number) =>
  Number.isSafeInteger(quantity) && quantity >= Number(product.min_qty) && quantity <= 5000 &&
  clampQuantity(product, quantity) === quantity;
const quickQuantities = (product: PublicProduct) => {
  // Presets are conveniences, not new order rules. Keep the four eligible masks
  // divisible by four as well as six, and preserve each supplier's actual packs.
  const mask = product.brand_slug === "biodance" && quickMaskCodes.has(product.ean ?? "");
  const paalmPacks=product.brand_slug==="paalm"?product.tiers.filter(t=>t.offerQuantity&&t.free_qty).map(t=>t.min_qty):[];
  return (paalmPacks.length?[6,...paalmPacks]:[6,12,18,24,36,48,60,72,96]).filter(n => (!mask || n % 4 === 0) && quickQuantityValid(product,n)).slice(0,6);
};

function SendSelection({disabled,activated}:{disabled:boolean;activated:boolean}){const {pending}=useFormStatus();return <button type="submit" disabled={disabled||pending} className="min-h-12 rounded-lg bg-[#142941] px-5 py-3 text-sm font-bold text-white disabled:opacity-50 md:col-span-2">{pending?"Transmission…":activated?"Envoyer ma sélection à TR1":"Activer mon compte et valider ma demande"}</button>;}
export function PublicCatalogueClient({ data, error, token, pharmacy, authEmail, activated, signedIn, savedSelection=null, selectionUnavailable=false, unavailableSelectionCount=0, freight=[], legacyCartKey }: { data: PublicCatalogueData; error: string; token:string; pharmacy:{name:string;city:string|null};authEmail:string|null;activated:boolean;signedIn:boolean;savedSelection?:SelectionItem[]|null;selectionUnavailable?:boolean;unavailableSelectionCount?:number;freight?:FreightGroup[];legacyCartKey?:string }) {
  // Cart, saved selections and transmission use only order-eligible products.
  const products = useMemo(()=>(data.products??[]).map(p=>paalmSchedules(p,data.brands??[])),[data.products,data.brands]);
  const catalogueProducts = useMemo<PublicProduct[]>(() => [
    ...products, ...(data.price_preview ?? []).map(p=>({...p,view_only:true}))
  ], [products,data.price_preview]);
  const brands = data.brands ?? [];
  const [query, setQuery] = useState("");
  const [brandFilter, setBrandFilter] = useState("all");
  const [browseProducts, setBrowseProducts] = useState(false);
  const browseRef = useRef<HTMLElement>(null);
  const brandRef = useRef<HTMLElement>(null);
  const scrollTarget = useRef<"products" | "brands" | null>(null);
  useEffect(() => {
    if (!scrollTarget.current) return;
    const el = scrollTarget.current === "products" ? browseRef.current : brandRef.current;
    scrollTarget.current = null;
    el?.focus({preventScroll:true});
    el?.scrollIntoView({block:"start"});
  }, [browseProducts, brandFilter]);
  function browseBrand(id: string) {
    setQuery(""); setCategoryFilter("all"); setBrandFilter(id);
    if (browseProducts && brandFilter === id) { browseRef.current?.scrollIntoView({block:"start"}); return; }
    scrollTarget.current = "products"; setBrowseProducts(true);
  }
  function returnToBrands() { scrollTarget.current = "brands"; setBrowseProducts(false); }
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [cartOverride, setCartOverride] = useState<Quantities | null>(null);
  const [draftQty, setDraftQty] = useState<Record<string,string>>({});
  const [importedCount, setImportedCount] = useState(0);
  const privateCartKey = "tr1-private-cart-"+token;
  const storedCart = useSyncExternalStore<string | null>(subscribe, () => read(privateCartKey) ?? "", () => null);
  const cartReady = storedCart !== null;
  const compatibleCart = useMemo(() => {
    const valid: Quantities = {};
    try {
      const saved = storedCart ? JSON.parse(storedCart) as Quantities : {};
      for (const product of products) {
        const qty = Number(saved?.[product.id]);
        if (Number.isFinite(qty) && qty >= product.min_qty) valid[product.id] = clampQuantity(product, qty);
      }
    } catch {
      // Invalid data in storage should not prevent browsing the catalogue.
    }
    return valid;
  }, [products, storedCart]);
  const cart = cartOverride ?? compatibleCart;
  const legacyRaw = useSyncExternalStore(subscribe, () => legacyCartKey ? read(legacyCartKey) : null, () => null);
  const legacy = useMemo(() => {
    let source: unknown;
    try { source = legacyRaw && legacyRaw.length < 32000 ? JSON.parse(legacyRaw) : null; } catch { source = null; }
    const draft = source as {version?: number; expiresAt?: string; selection?: Record<string, unknown>} | null;
    if (!draft || draft.version!==1 || !draft.expiresAt || !(Date.parse(draft.expiresAt)>Date.now()) || !draft.selection || typeof draft.selection!=="object" || Array.isArray(draft.selection)) return {lines:[] as [string,number][],unavailable:0};
    const available = new Map(products.map(p=>[p.id,p]));
    const lines: [string,number][]=[]; let unavailable=0;
    for (const [id,n] of Object.entries(draft.selection).slice(0,100)) {
      const p=available.get(id);
      if (!p || typeof n!=="number" || !Number.isSafeInteger(n) || n<=0 || clampQuantity(p,n)!==n) { unavailable++; continue; }
      lines.push([id,n]);
    }
    return {lines,unavailable};
  }, [legacyRaw,products]);
  const legacyRemaining = legacy.lines.filter(([id])=>!cart[id]);
  function setCart(update: (current: Quantities) => Quantities) {
    setCartOverride(current => update(current ?? compatibleCart));
  }

  const storedSelection = useSyncExternalStore(subscribe, () => {
    const savedByBrand = new Map<string, Quantities>();
    const compatible: Quantities = {};
    for (const product of products) {
      if (!savedByBrand.has(product.brand_slug)) savedByBrand.set(product.brand_slug, getQuantities(product.brand_slug));
      const saved = Number(savedByBrand.get(product.brand_slug)?.[product.id]);
      if (Number.isSafeInteger(saved) && saved > 0) compatible[product.id] = clampQuantity(product, saved);
    }
    return JSON.stringify(compatible);
  }, () => "{}");
  const publicSelection = useMemo(() => JSON.parse(storedSelection) as Quantities, [storedSelection]);

  const restored = useMemo(() => {
    const quantities:Record<string,number>={},interests:Record<string,number>={};let adjusted=0,unavailable=0;
    for(const item of savedSelection??[]){
      const product=products.find(p=>p.id===item.product_id);
      if(!product){unavailable++;continue;}
      if(item.quantity===null){interests[product.id]=Math.max(1,Number(product.min_qty));continue;}
      const quantity=clampQuantity(product,item.quantity);
      quantities[product.id]=quantity;
      if(quantity!==item.quantity)adjusted++;
    }
    return {quantities,interests,adjusted,unavailable};
  },[products,savedSelection]);
  const publicRemaining = Object.entries(savedSelection?restored.quantities:publicSelection).filter(([id]) => !cart[id]);

  const interestedRemaining=Object.entries(restored.interests).filter(([id])=>!cart[id]);

  function importPublicSelection(lines:[string,number][]) {
    if (!lines.length || Object.keys(cart).length+lines.length>100) return;
    setCart(current => {
      const next = {...current};
      for (const [id, quantity] of lines) if (!next[id]) next[id] = quantity;
      return next;
    });
    setImportedCount(lines.length);
  }

  useEffect(() => {
    if (cartOverride === null) return;
    try { window.localStorage.setItem(privateCartKey, JSON.stringify(cartOverride)); }
    catch { /* The basket remains usable in memory if storage is unavailable. */ }
  }, [cartOverride,privateCartKey]);

  const categories = useMemo(() =>
    [...new Set(catalogueProducts.map(p => p.category || "Autres"))].sort((a,b) => a.localeCompare(b,"fr")),
    [catalogueProducts]
  );
  const visible = useMemo(() => {
    const q = query.trim().toLocaleLowerCase("fr");
    return catalogueProducts.filter(p =>
      (brandFilter === "all" || p.brand_id === brandFilter) &&
      (categoryFilter === "all" || (p.category || "Autres") === categoryFilter) &&
      (!q || [p.name,p.brand,p.sku,p.ean,p.format,p.category,p.description,p.actives]
        .filter(Boolean).join(" ").toLocaleLowerCase("fr").includes(q))
    );
  }, [catalogueProducts, query, brandFilter, categoryFilter]);

  const cartLines = useMemo(() => products.filter(p => Number(cart[p.id]) > 0).map(p => {
    const quantity = Number(cart[p.id]), price = unitPrice(p, quantity);
    return { ...p, quantity, price, total: Math.round(quantity*price*100)/100 };
  }), [products, cart]);
  const cartCount = cartLines.reduce((sum,x) => sum+x.quantity, 0);
  const cartTotal = cartLines.reduce((sum,x) => sum+x.total, 0);
  const guardedCart = guidedCart(products, brands, cart, freight);
  const itemsJson = JSON.stringify(cartLines.map(x => ({ product_id: x.id, quantity: x.quantity })));

  function addToCart(product: PublicProduct, qty: number) {
    if (product.view_only || !quickQuantityValid(product,qty)) return;
    setCart(current => {
      const total = (current[product.id] ?? 0) + qty;
      if (!quickQuantityValid(product,total)) return current;
      return {...current,[product.id]:total};
    });
  }
  function changeCartQuantity(product: PublicProduct, raw: number) {
    setCart(current => ({ ...current, [product.id]: clampQuantity(product, raw) }));
  }

  return (
    <div className="space-y-7 pb-24">
      {error ? <p role="alert" className="rounded-xl border border-[#e8c6b7] bg-[#fff5f0] p-4 text-sm text-[#8b3922]">
        {error === "panier" ? "Le panier est incomplet. Vérifie les quantités puis réessaie." :
         error === "coordonnees" ? "Certaines coordonnées sont manquantes ou invalides." :
         error === "indisponible" ? "Le service est momentanément indisponible." :
         "La demande n'a pas pu être enregistrée. Vérifie les quantités minimales et les conditions des produits."}
      </p> : null}

      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#dce2d8] pb-4">
        <div className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-[.15em] text-[#52675a]">Espace officine · Accès privé</p><h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#142941] sm:text-3xl">{pharmacy.name}{pharmacy.city&&<span className="ml-2 whitespace-nowrap text-base font-normal text-[#657784]">{pharmacy.city}</span>}</h1></div>
        <a href="#panier" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[#d4dfd8] bg-white px-4 py-2 text-sm font-bold text-[#254237] hover:bg-[#edf3e9]"><ShoppingBag size={18}/><span>Mon panier ({cartCount})</span>{cartLines.length>0&&<span className="hidden text-xs font-medium sm:inline">· {money(cartTotal)} HT</span>}</a>
      </header>

      <section ref={brandRef} id="marques" tabIndex={-1} aria-labelledby="marques-title" className="scroll-mt-24 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><p className="text-[11px] font-bold uppercase tracking-[.15em] text-[#9b5d2e]">Catalogue professionnel</p><h2 id="marques-title" className="mt-1 text-3xl font-semibold tracking-tight text-[#142941]">Nos marques</h2></div>
          <button type="button" onClick={()=>browseBrand("all")} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[#d4dfd8] bg-white px-4 py-2 text-sm font-bold text-[#254237] hover:bg-[#edf3e9]"><Search size={16}/> Tous les tarifs HT</button>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {brands.map(brand=>{
            const brandProducts=catalogueProducts.filter(p=>p.brand_id===brand.id);
            const photos=[...new Map(brandProducts.filter(p=>p.image_url).map(p=>[p.image_url,p])).values()].slice(0,3);
            return <article key={brand.id} className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-[#e0e5df] bg-white shadow-sm">
              <div className="relative flex h-44 items-center justify-center gap-2 overflow-hidden bg-[#f5f4ee] px-4 pb-4 pt-12 sm:h-48" aria-label={"Aperçu de la gamme "+brand.name}>
                <div className="absolute left-3 top-3 z-10 rounded-lg bg-white"><span className="flex min-h-9 items-center rounded-lg px-3 text-xs font-semibold tracking-wide text-[#142941]">{brand.name}</span></div>
                {photos.length?photos.map(p=><div key={p.id} className="flex h-full min-w-0 max-w-[42%] flex-1 items-center justify-center"><ProductImage productId={p.id} src={p.image_url} name={p.name} brand={brand.name} compact className="h-full max-w-full object-contain"/></div>):(["beauty-of-joseon","mayilor","mel-uniq"].includes(brand.slug)?<BrandHero slug={brand.slug} name={brand.name}/>:<div aria-hidden="true" className="absolute inset-0 bg-gradient-to-br from-[#e7ece5] via-[#f5f4ee] to-[#e9e1d6]"/>)}
              </div>
              <div className="flex flex-1 flex-col gap-3 p-5">
                <div className="flex flex-wrap items-start justify-between gap-2"><h3 className="text-xl font-semibold tracking-tight text-[#142941]">{brand.name}</h3><span className="text-xs font-medium text-[#52675a]">{brandProducts.length?brandProducts.length+(brandProducts.length===1?" référence":" références"):"Présentation"}</span></div>
                <BrandBadges slug={brand.slug} compact/>
                {brand.short_description&&<p className="text-sm leading-6 text-[#657784]">{brand.short_description}</p>}
                {brandProducts.length?<button type="button" onClick={()=>browseBrand(brand.id)} aria-label={"Voir les tarifs HT de "+brand.name} className="mt-auto inline-flex min-h-11 items-center justify-between gap-3 rounded-lg bg-[#254237] px-4 py-3 text-sm font-bold text-white hover:bg-[#365447]">Voir les tarifs HT <ArrowRight size={17}/></button>:<a className="mt-auto inline-flex min-h-11 items-center justify-between gap-3 rounded-lg border border-[#d4dfd8] px-4 py-3 text-sm font-bold text-[#254237]" href={"/vitrine/brands/"+encodeURIComponent(brand.slug)} referrerPolicy="no-referrer" target="_blank" rel="noopener noreferrer">Voir la gamme · Sur demande <ArrowRight size={17}/></a>}
              </div>
            </article>;
          })}
          <a href={"/vitrine/prive/"+token+"/vog-protect"} referrerPolicy="no-referrer" target="_blank" rel="noopener noreferrer" className="flex min-h-24 flex-col justify-center gap-2 rounded-xl border border-[#d4dfd8] bg-[#f5f8f6] p-5 text-[#254237]">
            <span className="text-xs font-semibold uppercase tracking-wide">Fournitures pour l’officine</span>
            <span className="flex items-center justify-between gap-2 text-xl font-semibold">Vog Protect <ArrowRight size={18}/></span>
            <span className="text-sm">495 références · Barème HT</span>
          </a>
        </div>
      </section>

      <nav aria-label="Étapes de la demande professionnelle" className="grid grid-cols-3 gap-1 rounded-xl border border-[#dce2d8] bg-[#fcfbf6] p-1 text-center sm:gap-3 sm:p-2">
        <a href="#marques" className="rounded-lg px-1 py-3 text-xs font-bold text-[#254237] hover:bg-[#edf0e7]">1. Découvrir les marques</a>
        <a href="#panier" className="rounded-lg px-1 py-3 text-xs font-bold text-[#254237] hover:bg-[#edf0e7]">2. Vérifier la sélection</a>
        <a href={cartLines.length?"#transmission":"#marques"} className="rounded-lg px-1 py-3 text-xs font-bold text-[#254237] hover:bg-[#edf0e7]">3. Transmettre à TR1</a>
      </nav>
      {!authEmail&&<details className="rounded-xl border bg-white px-4 py-3">
        <summary className="cursor-pointer text-sm font-bold text-[#254237]">Retrouver une sélection envoyée depuis un autre appareil</summary>
        <p className="mt-2 text-sm text-[#52675a]">Utilisez l’adresse professionnelle de la demande d’origine. La vérification protège votre sélection et n’envoie aucune demande commerciale.</p>
        <InvitationLogin token={token} signedIn={signedIn} restoreSelection/>
      </details>}
      {selectionUnavailable&&<p role="status" className="rounded-lg border bg-white p-3 text-sm text-[#52675a]">La sélection en ligne est temporairement indisponible. Réessayez en actualisant la page. Votre panier actuel reste intact.</p>}
      {savedSelection&&(restored.unavailable+unavailableSelectionCount)>0&&<p role="status" className="rounded-lg border bg-white p-3 text-sm text-[#52675a]">{restored.unavailable+unavailableSelectionCount} référence(s) d’origine ne figurent plus dans le catalogue pro et ne seront pas ajoutées.</p>}
      {cartReady&&publicRemaining.length>0&&<section aria-label="Reprendre votre sélection publique" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#d8e2d4] bg-[#edf3e9] px-4 py-3">
        <div><p className="text-sm font-bold text-[#254237]">{savedSelection?"Votre sélection envoyée à TR1 est disponible":"Votre sélection précédente est disponible"}</p><p className="mt-1 text-xs leading-5 text-[#52675a]">Votre panier actuel est conservé. {(!savedSelection||restored.adjusted>0)&&"Les quantités peuvent être ajustées aux minimums et multiples du catalogue pro. "}Rien n’est envoyé automatiquement.</p></div>
        {Object.keys(cart).length+publicRemaining.length>100&&<p role="status" className="text-xs text-[#52675a]">Le panier pro accepte 100 références. Retirez des lignes du panier avant de reprendre cette sélection.</p>}
        <button type="button" onClick={()=>importPublicSelection(publicRemaining)} disabled={Object.keys(cart).length+publicRemaining.length>100} className="disabled:opacity-50 min-h-11 rounded-lg bg-[#254237] px-3 py-2 text-sm font-bold text-white hover:bg-[#365447]">Reprendre ma sélection ({publicRemaining.length})</button>
      </section>}
      {cartReady&&interestedRemaining.length>0&&<section aria-label="Reprendre les références repérées" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#d8e2d4] bg-[#edf3e9] px-4 py-3">
        <div><p className="text-sm font-bold text-[#254237]">Retrouvez les références repérées dans la vitrine</p><p className="mt-1 text-xs leading-5 text-[#52675a]">Aucune quantité n’a été choisie dans la vitrine. Si vous ajoutez ces références, le panier démarre au minimum pro pour chacune. Vous pourrez modifier les quantités avant toute transmission. Les lignes déjà au panier restent intactes.</p></div>
        {Object.keys(cart).length+interestedRemaining.length>100&&<p role="status" className="text-xs text-[#52675a]">Le panier pro accepte 100 références. Retirez des lignes du panier avant de reprendre ces références.</p>}
        <button type="button" onClick={()=>importPublicSelection(interestedRemaining)} disabled={Object.keys(cart).length+interestedRemaining.length>100} className="min-h-11 rounded-lg bg-[#254237] px-3 py-2 text-sm font-bold text-white hover:bg-[#365447] disabled:opacity-50">Ajouter au minimum pro ({interestedRemaining.length})</button>
      </section>}
      {cartReady&&(legacyRemaining.length>0||legacy.unavailable>0)&&<section aria-label="Retrouver votre panier précédent" className="rounded-xl border border-[#d8e2d4] bg-[#edf3e9] p-4">
        <p className="font-bold text-sm text-[#254237]">Votre panier précédent est disponible sur cet appareil.</p>
        <p className="mt-1 text-xs leading-5 text-[#52675a]">Les références et quantités compatibles peuvent être reprises sans écraser votre sélection actuelle. Vérifiez les conditions actualisées avant de transmettre. {legacy.unavailable>0&&`${legacy.unavailable} référence(s) doivent être vérifiées avec TR1.`}</p>
        {legacyRemaining.length>0&&<button type="button" className="mt-3 rounded-lg bg-[#254237] px-4 py-2 text-sm font-bold text-white disabled:opacity-50" disabled={Object.keys(cart).length+legacyRemaining.length>100} onClick={()=>importPublicSelection(legacyRemaining)}>Reprendre les {legacyRemaining.length} références compatibles</button>}
      </section>}
      {importedCount>0&&<p role="status" className="rounded-lg bg-[#edf3e9] px-4 py-3 text-sm font-bold text-[#254237]">{importedCount} {importedCount===1?"référence ajoutée":"références ajoutées"} à votre sélection pro.</p>}
      {browseProducts&&<details className="rounded-xl border border-[#dce5e9] bg-white p-5 sm:p-6">
        <summary className="cursor-pointer text-sm font-bold text-[#254237]">Conditions commerciales {brandFilter==="all"?"des marques":brands.find(b=>b.id===brandFilter)?.name}</summary>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><p className="text-xs font-bold uppercase tracking-wider text-[#9b5d2e]">Les marques</p><h2 className="mt-1 text-xl font-extrabold text-[#142941]">Un catalogue multimarque</h2></div>
          <span className="text-xs text-[#6a7b87]">{brands.length} marque(s) · {catalogueProducts.length} référence(s) avec tarif HT</span>
        </div>
        {brands.length ? <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {brands.filter(brand=>brandFilter==="all"||brand.id===brandFilter).map(brand => <article key={brand.id} className="rounded-xl border border-[#e5e9eb] p-4">
            <div className="flex items-start justify-between gap-3"><h3 className="font-bold text-[#142941]">{brand.name}</h3>{products.some(p=>p.brand_id===brand.id) ? <BadgeCheck size={17} className="shrink-0 text-[#35765e]"/> : <PackageOpen size={17} className="shrink-0 text-[#9a7b56]"/>}</div>
            <p className={"mt-2 text-[11px] font-semibold " + (products.some(p=>p.brand_id===brand.id) ? "text-[#35765e]" : "text-[#94683e]")}>{products.some(p=>p.brand_id===brand.id) ? "Sélection commerciale disponible" : catalogueProducts.some(p=>p.brand_id===brand.id) ? "Tarifs HT disponibles · sur demande" : "Présentation disponible"}</p>
            {!products.some(p=>p.brand_id===brand.id) ? <p className="mt-2 text-xs leading-5 text-[#6e7d88]">Contactez TR1 pour une proposition de référencement.</p> : null}
            {brand.short_description ? <p className="mt-2 text-sm leading-6 text-[#657784]">{brand.short_description}</p> : null}
            {brand.catalogue_note ? <p className="mt-2 text-xs leading-5 text-[#657784]">{brand.catalogue_note}</p> : null}
            {brand.terms ? <div className="mt-3 space-y-1 border-t pt-3 text-xs text-[#526878]">
              <p className="font-bold text-[#142941]">Conditions commerciales vérifiées</p>
              {brand.terms.minimum_order_units ? <p>Minimum : {brand.terms.minimum_order_units} unités</p> : null}
              {brand.terms.minimum_order_ht ? <p>Minimum de commande : {money(brand.terms.minimum_order_ht)} HT</p> : null}
              {brand.terms.shipping_fee_ht ? <p>Frais de port : {money(brand.terms.shipping_fee_ht)} HT</p> : null}
              {brand.terms.free_shipping_from_ht && !freight.some(group=>group.brands.includes(brand.slug)) ? <p>Franco · {money(brand.terms.free_shipping_from_ht)} HT net</p> : null}
            </div> : <p className="mt-3 border-t pt-3 text-xs text-[#8a6a4a]">Conditions de marque à confirmer auprès de TR1.</p>}
            {brand.offers?.length ? <div className="mt-3 space-y-3 border-t pt-3">
              <p className="text-xs font-bold text-[#142941]">Offres d’implantation publiées</p>
              {brand.offers.map(offer => <div key={offer.id} className="rounded-lg bg-[#f7f8f7] p-3">
                <p className="text-sm font-bold text-[#142941]">{offer.title}</p>
                {offer.summary ? <p className="mt-1 text-xs leading-5 text-[#667884]">{offer.summary}</p> : null}
                <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-[#526878]">
                  {offer.min_distinct_references ? <span>{offer.min_distinct_references} réf. minimum</span> : null}
                  {offer.min_units_per_reference ? <span>{offer.min_units_per_reference} u./réf.</span> : null}
                  {offer.free_units_per_reference ? <span>{offer.free_units_per_reference} u. offertes/réf.</span> : null}
                  {offer.min_total_paid_units ? <span>{offer.min_total_paid_units} u. payantes</span> : null}
                  {offer.fixed_pack_ht ? <span>Pack : {money(offer.fixed_pack_ht)} HT</span> : null}
                  {offer.discount_pct ? <span>{Number(offer.discount_pct)} % de remise</span> : null}
                </div>
                {offer.lines.length ? <ul className="mt-2 space-y-1 text-xs text-[#526878]">
                  {offer.lines.map(line => <li key={line.product_id}>{line.product_name} · {line.paid_units} payée(s) + {line.free_units} offerte(s)</li>)}
                </ul> : null}
                {offer.offer_conditions ? <p className="mt-2 text-xs leading-5 text-[#667884]">{offer.offer_conditions}</p> : null}
                {offer.plv_commitment ? <p className="mt-1 text-xs text-[#667884]">PLV : {offer.plv_commitment}</p> : null}
                {offer.training_commitment ? <p className="mt-1 text-xs text-[#667884]">Formation : {offer.training_commitment}</p> : null}
                {offer.shipping_terms ? <p className="mt-1 text-xs text-[#667884]">Livraison : {offer.shipping_terms}</p> : null}
                {offer.valid_until ? <p className="mt-2 text-[11px] font-semibold text-[#8b572a]">Valable jusqu’au {new Date(offer.valid_until+"T12:00:00").toLocaleDateString("fr-FR")}</p> : null}
              </div>)}
            </div> : null}
          </article>)}
        </div> : <p className="mt-5 rounded-lg bg-[#f7f8f8] p-5 text-sm leading-6 text-[#647582]">Demandez à TR1 une présentation commerciale.</p>}
      </details>}

      {browseProducts&&<section ref={browseRef} id="produits" tabIndex={-1} className="scroll-mt-24 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><button type="button" onClick={returnToBrands} className="mb-2 text-sm font-semibold text-[#254237] underline underline-offset-4">← Toutes les marques</button><p className="text-xs font-bold uppercase tracking-wider text-[#9b5d2e]">Catalogue produits</p><h2 className="mt-1 text-2xl font-extrabold text-[#142941]">{brandFilter==="all"?"Toutes les références":brands.find(b=>b.id===brandFilter)?.name??"Les références disponibles"}</h2><p className="mt-1 text-sm text-[#6b7a86]">{visible.length} résultat(s) sur {catalogueProducts.length}</p></div>
        </div>
        {freight.map(group=>{
          const eligible=brands.filter(b=>group.brands.includes(b.slug));
          const threshold=group.franco?.["1"];
          if(!eligible.length||!threshold||!eligible.every((_,i)=>group.franco?.[String(i+1)]===threshold))return null;
          if(brandFilter!=="all"&&!eligible.some(b=>b.id===brandFilter))return null;
          return <dl key={group.name} aria-label={"Franco · "+group.name} className="grid grid-cols-2 items-start gap-x-4 gap-y-3 rounded-xl border border-[#dce3e8] bg-white px-4 py-3 text-sm text-[#142941] sm:grid-cols-[minmax(8rem,1fr)_minmax(0,3fr)_auto]">
            <div><dt className="text-xs text-[#526375]">Fournisseur</dt><dd className="mt-1 font-semibold">{group.name}</dd></div>
            <div className="order-last col-span-2 sm:order-none sm:col-span-1"><dt className="text-xs text-[#526375]">{eligible.length>1?"Marques cumulables":"Marque"}</dt><dd className="mt-1">{eligible.map(b=>b.name).join(" · ")}</dd></div>
            <div className="text-right"><dt className="text-xs text-[#526375]">Franco de port</dt><dd className="mt-1 font-semibold text-[#245c48]">{(threshold/100).toLocaleString("fr-FR")} € HT net</dd></div>
          </dl>;
        })}
        <div className="grid gap-3 rounded-xl border border-[#dce5e9] bg-white p-4 md:grid-cols-[minmax(0,1fr)_210px_210px]">
          <label className="relative block"><span className="mb-1.5 block text-xs font-semibold text-[#596f7e]">Rechercher une référence</span>
            <Search size={16} className="absolute bottom-3.5 left-3 text-[#7b8b95]"/>
            <input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Nom, actif, EAN, référence…" className="h-11 w-full rounded-lg border border-[#d5dfe4] pl-10 pr-3 text-base outline-none focus:border-[#456c82]"/>
          </label>
          <label className="block"><span className="mb-1.5 block text-xs font-semibold text-[#596f7e]">Marque</span>
            <select value={brandFilter} onChange={e=>setBrandFilter(e.target.value)} className="h-11 w-full rounded-lg border border-[#d5dfe4] bg-white px-3 text-sm">
              <option value="all">Toutes les marques</option>{brands.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </label>
          <label className="block"><span className="mb-1.5 block text-xs font-semibold text-[#596f7e]">Rayon</span>
            <select value={categoryFilter} onChange={e=>setCategoryFilter(e.target.value)} className="h-11 w-full rounded-lg border border-[#d5dfe4] bg-white px-3 text-sm">
              <option value="all">Tous les rayons</option>{categories.map(c=><option key={c} value={c}>{c}</option>)}
            </select>
          </label>
        </div>
        {visible.length ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map(product => {
            const rawQty = draftQty[product.id] ?? String(product.min_qty);
            const typedQty = /^\d{1,4}$/.test(rawQty) ? Number(rawQty) : 0;
            const validQty = quickQuantityValid(product,typedQty);
            const qty = validQty ? typedQty : Number(product.min_qty);
            const price = unitPrice(product, qty);
            const gifts = validQty ? paalmGift(product,qty) : null;
            const hasPaalmOffers = product.brand_slug==="paalm"&&product.tiers.some(t=>t.offerQuantity&&t.free_qty);
            const effectivePrice = gifts ? gifts.effective/100 : price;
            const pvc=Number(product.retail_ttc);
            const officialPvc=Number.isFinite(pvc)&&pvc>0?pvc:null;
            const vat=Number(product.vat_rate);
            const coefficient = officialPvc && effectivePrice > 0 ? officialPvc/effectivePrice : null;
            const margin=officialPvc&&effectivePrice>0&&Number.isFinite(vat)&&vat>=0&&vat<=100?100*(1-effectivePrice*(1+vat/100)/officialPvc):null;
            const observed=product.observed_retail;
            const inCart = cart[product.id] ?? 0;
            const presets = quickQuantities(product);
            const canAdd = validQty && quickQuantityValid(product,inCart + typedQty);
            return <article key={product.id} className="flex flex-col overflow-hidden rounded-xl border border-[#e0e7e9] bg-white shadow-[0_2px_12px_rgb(14_29_49/0.035)]">
              <div className="flex h-40 items-center justify-center border-b bg-[#f4f0e7] p-4 sm:h-48 sm:p-5"><ProductImage productId={product.id} src={product.image_url} name={product.name} brand={product.brand} className="h-full max-w-full object-contain"/></div>
              <div className="flex flex-1 flex-col p-4 sm:p-5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#5e7c90]">{product.brand}</p>
                <h3 className="mt-2 text-lg font-extrabold text-[#142941]">{product.name}</h3>
                <p className="mt-1 text-xs text-[#72818b]">{product.format || "Format non précisé"} · {product.ean ? "EAN " + product.ean : "Réf. " + product.sku}</p>
                <p className="mt-2 inline-flex w-fit rounded-full bg-[#f4f1e8] px-2.5 py-1 text-[10px] font-bold text-[#7c6234]">{product.commercial_status}</p>
                <p className="mt-1 text-[11px] leading-5 text-[#7a6c54]">{product.commercial_note}</p>
                <div className="mt-4 border-t pt-4">
                  <div className="flex items-end justify-between gap-3">
                    <div><p className="text-[11px] text-[#72818b]">{gifts?"Prix de revient indicatif HT / unité reçue":"Prix d’achat indicatif HT"}</p><p className={"mt-1 text-xl font-extrabold "+(gifts?"text-[#245b41]":"text-[#142941]")}>{money(effectivePrice)}</p>{gifts&&<p className="text-[11px] text-[#657783]">Prix facturé : {money(price)} HT / unité payée</p>}</div>
                    <div className="text-right text-[11px] text-[#72818b]">
                      {officialPvc!==null?<><p>PVC conseillé TTC{product.brand_slug==="paalm"?" · grille 2026":""}</p><p className="mt-1 text-xl font-extrabold text-[#142941]">{money(officialPvc)}</p></>:observed?<><p>Prix moyen observé TTC</p><p className="mt-1 text-lg font-bold text-[#425b67]">{money(observed.value)}</p><p>Relevé {new Date(observed.observedOn+"T12:00:00").toLocaleDateString("fr-FR")} · {observed.sellers} vendeur(s)</p><p>PVC non communiqué</p></>:<><p>PVC conseillé TTC</p><p className="mt-1 text-sm font-bold text-[#526b7b]">À confirmer</p></>}
                    </div>
                  </div>
                  <p className="mt-2 text-[11px] leading-5 text-[#526b7b]">TVA : {vat} % {coefficient?<>· Coeff. {gifts?"sur revient":"PVC TTC / PA HT"} : <strong>× {coefficient.toFixed(2).replace(".",",")}</strong></>:null}{margin!==null?<> · Marge brute estimée : <strong>{margin.toLocaleString("fr-FR",{maximumFractionDigits:1})} %</strong></>:null}</p>
                  {gifts&&<div role="status" className="mt-3 rounded-lg border border-[#d1e4d4] bg-[#edf4ee] p-3 text-xs leading-5 text-[#254237]">
                    <p className="font-bold">{qty} payées + {gifts.delivered-qty} UG offertes = {gifts.delivered} reçues</p>
                    <p>Total facturé : <strong>{money(qty*price)} HT</strong> · −{((gifts.delivered-qty)*100/gifts.delivered).toLocaleString("fr-FR",{maximumFractionDigits:1})} % de revient</p>
                    <p>UG indicatives selon la grille 2026, à confirmer avant commande.</p>
                  </div>}
                  {hasPaalmOffers?<p className="mt-2 text-[11px] text-[#526b7b]">Paliers UG : {product.tiers.filter(t=>t.free_qty).map(t=>t.min_qty+"+"+t.free_qty).join(" · ")}. Hors paliers exacts, UG à confirmer.</p>:product.tiers.length ? <p className="mt-2 text-[11px] text-[#526b7b]">Paliers indicatifs : {product.tiers.map(t=>t.min_qty + " u. · " + money(t.price_ht)).join("  |  ")}</p> : null}
                  <p className="mt-2 text-[11px] text-[#657783]">Minimum : {product.min_qty} unité(s) · Multiple : {product.qty_step}</p>
                </div>
                {product.view_only ? <a href={"/vitrine/brands/"+encodeURIComponent(product.brand_slug)+"#conditions"}
                  referrerPolicy="no-referrer" target="_blank" rel="noopener noreferrer"
                  className="mt-auto inline-flex min-h-11 items-center gap-2 pt-4 text-sm font-bold text-[#254237] underline underline-offset-4">
                  Voir les conditions d’implantation <ArrowRight size={15}/>
                </a> : <div className="mt-auto space-y-2 pt-4">
                  {presets.length>0&&<div role="group" aria-label={"Quantités rapides pour "+product.name}>
                    <p className="mb-1.5 text-[11px] font-semibold text-[#5d7180]">Quantités rapides</p>
                    <div className="flex flex-wrap gap-1.5">
                      {presets.map(n=><button type="button" key={n} aria-label={n+" unités de "+product.name}
                        aria-pressed={validQty&&typedQty===n} onClick={()=>setDraftQty(current=>({...current,[product.id]:String(n)}))}
                        className="min-h-11 min-w-11 rounded-lg border border-[#d5dfe4] bg-white px-2 text-sm font-bold text-[#254237] hover:bg-[#edf3e9] aria-pressed:border-[#254237] aria-pressed:bg-[#254237] aria-pressed:text-white">{n}{hasPaalmOffers&&!!paalmGift(product,n)&&<span className="ml-1 text-[10px]">+{paalmGift(product,n)!.delivered-n} UG</span>}</button>)}
                    </div>
                  </div>}
                  <div className="flex flex-wrap items-end gap-2">
                    <label className="grid gap-1 text-[11px] font-semibold text-[#5d7180]">Quantité
                      <input type="text" inputMode="numeric" pattern="[0-9]*" maxLength={4} value={rawQty}
                        aria-invalid={!validQty||undefined} onChange={e=>{const value=e.currentTarget.value;if(/^\d{0,4}$/.test(value))setDraftQty(current=>({...current,[product.id]:value}));}}
                        className="h-11 w-20 rounded-lg border border-[#d5dfe4] px-2 text-center text-base"/>
                    </label>
                    <button type="button" disabled={!canAdd} onClick={()=>addToCart(product,typedQty)} className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-[#254237] px-3 py-2 text-xs font-bold text-white hover:bg-[#365447] disabled:opacity-40"><ShoppingBag size={15}/>{validQty?"Ajouter "+typedQty+" u.":"Ajouter au panier"}</button>
                  </div>
                  {!canAdd&&<p role="status" className="text-xs font-semibold text-[#9b4325]">Vérifiez la quantité et le conditionnement autorisé (maximum 5 000 unités au panier).</p>}
                </div>}
                {inCart ? <p className="mt-2 text-[11px] font-semibold text-[#32735a]"><Check size={12} className="mr-1 inline"/> {inCart} unité(s) déjà sélectionnée(s)</p> : null}
                {(product.description||product.benefits||product.actives||product.usage_advice||product.precautions||product.inci)&&<details className="mt-4 rounded-lg border border-[#e1e6dd] bg-[#fbfaf6] p-3 text-xs text-[#43574f]">
                  <summary className="flex min-h-7 cursor-pointer items-center justify-between gap-2 font-bold">Fiche produit et conseils <ChevronDown size={16} aria-hidden="true"/></summary>
                  {product.description&&<p className="mt-2 leading-5">{product.description}</p>}
                  {product.benefits&&<p className="mt-2 leading-5"><strong>Bénéfices :</strong> {product.benefits}</p>}
                  {product.actives&&<p className="mt-2 leading-5"><strong>Actifs :</strong> {product.actives}</p>}
                  {product.usage_advice&&<p className="mt-2 leading-5"><strong>Utilisation :</strong> {product.usage_advice}</p>}
                  {product.precautions&&<p className="mt-2 leading-5"><strong>Précautions :</strong> {product.precautions}</p>}
                  {product.inci&&<p className="mt-2 whitespace-pre-line leading-5"><strong>Composition / INCI :</strong> {product.inci}</p>}
                </details>}
              </div>
            </article>;
          })}
        </div> : <div className="rounded-xl border border-dashed border-[#cfdadd] bg-white p-8 text-center">
          <PackageOpen size={30} className="mx-auto text-[#82939d}"/>
          <p className="mt-3 font-bold text-[#142941]">{catalogueProducts.length ? "Aucune référence ne correspond à votre recherche." : "Le catalogue est en cours de préparation."}</p>
          <p className="mt-2 text-sm leading-6 text-[#687b88]">{catalogueProducts.length ? "Modifiez vos filtres pour élargir la sélection." : "Contactez TR1 pour obtenir une proposition."}</p>
        </div>}
      </section>}

      <GuidedOfficineCart products={products} brands={brands} selection={cart} freight={freight} actionLabel="Continuer vers ma demande" actionHref="#transmission" onBrowse={()=>browseBrand("all")} onQuantity={(id, n)=>{
        const product=products.find(p=>p.id===id); if(!product)return;
        if(n===0){setCart(previous=>{const next={...previous};delete next[id];return next;});return;}
        changeCartQuantity(product,n);
      }}/>

      {cartLines.length ? <section id="transmission" className="scroll-mt-24 rounded-2xl border border-[#dce5e9] bg-white p-5 sm:p-7">
        <p className="text-xs font-bold uppercase tracking-wider text-[#9b5d2e]">Dernière étape</p>
        <h2 className="mt-1 text-2xl font-extrabold text-[#142941]">Transmettre ma demande à TR1</h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-[#687b88]">Renseignez les coordonnées de l’officine. TR1 reprend contact si nécessaire, vérifie les conditions et transmet chaque demande à la marque concernée.</p>
        {!authEmail?<div className="mt-5 rounded-xl border bg-[#f5f8f8] p-5"><h3 className="font-bold">Vérifiez votre e-mail professionnel</h3><p className="mt-2 text-sm text-[#69717d]">Votre sélection est conservée dans ce navigateur. Connectez-vous avec le lien reçu par e-mail puis validez votre demande. Votre compte sera activé sans mot de passe à la première demande acceptée par la plateforme.</p><InvitationLogin token={token} signedIn={signedIn}/></div>:<form action={submitPublicCatalogueRequestAction} className="mt-6 grid gap-4 md:grid-cols-2">
          <input type="hidden" name="items_json" value={itemsJson}/><input type="hidden" name="token" value={token}/>
          <div className="absolute -left-[10000px] h-px w-px overflow-hidden" aria-hidden="true"><label>Ne pas remplir<input name="website" tabIndex={-1} autoComplete="off"/></label></div>
          <label className="grid gap-1.5 text-xs font-semibold text-[#4e6575]">Nom et prénom du contact *
            <input name="contact_name" required minLength={2} maxLength={120} autoComplete="name" className="h-12 rounded-lg border border-[#d5dfe4] px-3 text-sm"/>
          </label>
          <div className="rounded-lg bg-[#f5f8f8] p-3 text-sm"><span className="block text-xs text-[#69717d]">Officine déjà renseignée</span><strong>{pharmacy.name}</strong></div>
          <label className="grid gap-1.5 text-xs font-semibold text-[#4e6575]">E-mail professionnel vérifié
            <input name="email" type="email" readOnly value={authEmail} required maxLength={254} autoComplete="email" className="h-12 rounded-lg border border-[#d5dfe4] px-3 text-sm"/>
          </label>
          <label className="grid gap-1.5 text-xs font-semibold text-[#4e6575]">Téléphone
            <input name="phone" type="tel" maxLength={30} autoComplete="tel" className="h-12 rounded-lg border border-[#d5dfe4] px-3 text-sm"/>
          </label>
          {pharmacy.city?<input type="hidden" name="city" value={pharmacy.city}/>:<label className="grid gap-1.5 text-xs font-semibold">Ville *<input name="city" required minLength={2} maxLength={120} autoComplete="address-level2" className="h-12 rounded-lg border px-3 text-sm"/></label>}
          
          
          <label className="grid gap-1.5 text-xs font-semibold text-[#4e6575] md:col-span-2">Précision ou demande particulière
            <textarea name="note" rows={3} maxLength={1500} className="rounded-lg border border-[#d5dfe4] p-3 text-sm"/>
          </label>
          <div className="rounded-xl bg-[#f5f8f8] p-4 text-xs leading-5 text-[#566e7d] md:col-span-2"><p className="flex items-start gap-2"><ShieldCheck size={16} className="mt-0.5 shrink-0"/> Cette transmission n’est pas une commande ferme ni un paiement. TR1 est l’intermédiaire commercial ; chaque marque confirme la commande, la disponibilité, la livraison et la facturation.</p></div>
          <SendSelection disabled={!cartReady||cartLines.length===0||guardedCart.invalid||guardedCart.knownMinimumBlocked} activated={activated}/>
          <p className="text-[11px] leading-5 text-[#788691] md:col-span-2">Les coordonnées transmises sont utilisées par TR1 pour traiter votre demande et peuvent être communiquées à la marque concernée uniquement pour son traitement. Consultez la <a href="/politique-de-confidentialite" className="underline">politique de confidentialité</a>.</p>
        </form>}
      </section> : null}

      {cartLines.length>0&&<div className="fixed inset-x-0 bottom-0 z-40 border-t bg-white/95 px-3 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] shadow-lg sm:hidden"><a href="#panier" className="mx-auto flex max-w-lg items-center justify-between rounded-lg bg-[#142941] px-4 py-3 text-sm font-bold text-white"><span>{cartLines.length} réf. · {money(cartTotal)} HT</span><span>Voir mon panier →</span></a></div>}
      <section className="flex flex-col gap-3 rounded-xl border border-[#e9dfcf] bg-[#fffaf2] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div><p className="flex items-center gap-2 text-sm font-bold text-[#74502f]"><ShieldCheck size={17}/> Le rôle de TR1 PHARMA</p><p className="mt-1 max-w-3xl text-xs leading-5 text-[#80684e]">TR1 présente les gammes, accompagne le pharmacien et transmet les demandes. Les marques restent responsables de la confirmation, de la logistique, de la livraison et de la facturation.</p></div>
        <span className="shrink-0 text-xs font-semibold text-[#74502f]">TR1 reste votre interlocuteur pour le suivi.</span>
      </section>
    </div>
  );
}
