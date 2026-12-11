import Link from "next/link";
import {ProductImage} from "@/app/(public)/vitrine/product-image";
import {RestrictedDraftProvider, RestrictedDraftNav, RestrictedDraftAdd, RestrictedDraftSummary} from "./restricted-draft-cart";
import {priceChoices,type CartQuantities,type FreightGroup,type OfficineProduct} from "@/lib/catalogue/officine-cart";

type CommercialValue = number|string;
type PresentationTerms = {
  minimum_order_units: number|null;
  minimum_order_ht: CommercialValue|null;
  shipping_fee_ht: CommercialValue|null;
  free_shipping_from_ht: CommercialValue|null;
};
type PresentationOffer = {
  id: string;
  title: string;
  summary: string|null;
  min_distinct_references: number|null;
  min_units_per_reference: number|null;
  free_units_per_reference: number|null;
  min_total_paid_units: number|null;
  min_order_ht: CommercialValue|null;
  fixed_pack_ht: CommercialValue|null;
  discount_pct: CommercialValue|null;
  offer_conditions: string|null;
  plv_commitment: string|null;
  training_commitment: string|null;
  shipping_terms: string|null;
  valid_from: string|null;
  valid_until: string|null;
  lines: {product_id:string;product_name:string;paid_units:number;free_units:number;line_note:string|null}[];
};
type Brand = {id:string;name:string;slug:string;terms:PresentationTerms|null;offers:PresentationOffer[]};
type Product = {
  id?:string;brand_slug:string;name:string;ean:string|null;format:string|null;image_url:string|null;
  retail_ttc?:CommercialValue|null;vat_rate?:CommercialValue|null;
  price_ht:CommercialValue|null;min_qty:number;qty_step:number;
  tiers:{min_qty:number;price_ht:CommercialValue|null}[];
};
export type RestrictedPresentationData = {
  mode: "presentation_without_korean_terms";
  pharmacy: {name:string;city:string|null};
  expires_at: string;
  brands: Brand[];
  products: Product[];
  discovery_brands: {name:string;slug:string}[];
};

const productKey = (p:Product) => p.id ?? JSON.stringify([p.brand_slug,p.name,p.ean,p.format]);
const euros = new Intl.NumberFormat("fr-FR",{style:"currency",currency:"EUR"});
const date = new Intl.DateTimeFormat("fr-FR",{dateStyle:"long",timeZone:"Europe/Paris"});
const protectedBrands = new Set(["beauty-of-joseon","biodance","cosrx","dr-althea","medicube"]);
function ht(value:CommercialValue|null) {
  return value!==null&&Number.isFinite(Number(value)) ? euros.format(Number(value))+" HT" : null;
}

function BrandConditions({brand,products}:{brand:Brand;products:Product[]}) {
  const hasConditions=Boolean(brand.terms||brand.offers.length||products.length);
  const t=brand.terms;
  return <section id={brand.slug} className="scroll-mt-24 rounded-2xl border border-[#dce5e9] bg-white p-5 sm:p-7">
    <h2 className="text-xl font-bold text-[#142941]">{brand.name}</h2>
    {!hasConditions&&<p className="mt-2 text-sm text-[#526878]">Conditions à confirmer auprès de TR1 PHARMA.</p>}
    {t&&<dl className="mt-3 flex flex-wrap gap-3 text-sm text-[#526878]">
      {t.minimum_order_units!==null&&<div><dt>Minimum</dt><dd className="font-semibold">{t.minimum_order_units} unités</dd></div>}
      {ht(t.minimum_order_ht)&&<div><dt>Minimum de commande</dt><dd className="font-semibold">{ht(t.minimum_order_ht)}</dd></div>}
      {ht(t.shipping_fee_ht)&&<div><dt>Port</dt><dd className="font-semibold">{ht(t.shipping_fee_ht)}</dd></div>}
      {ht(t.free_shipping_from_ht)&&<div><dt>Franco</dt><dd className="font-semibold">{ht(t.free_shipping_from_ht)}</dd></div>}
    </dl>}
    {brand.offers.length>0&&<div className="mt-4 grid gap-3 md:grid-cols-2">{brand.offers.map(o=>
      <article key={o.id} className="rounded-lg border border-[#dedfd7] bg-[#faf9f4] p-4 text-sm">
        <h3 className="font-bold text-[#142941]">{o.title}</h3>
        {o.summary&&<p className="mt-2">{o.summary}</p>}
        <ul className="mt-2 space-y-1">
          {o.min_distinct_references!==null&&<li>Minimum de références : {o.min_distinct_references}</li>}
          {o.min_units_per_reference!==null&&<li>Minimum par référence : {o.min_units_per_reference} unités</li>}
          {o.free_units_per_reference!==null&&<li>Unités offertes par référence : {o.free_units_per_reference}</li>}
          {o.min_total_paid_units!==null&&<li>Quantité facturée minimale : {o.min_total_paid_units} unités</li>}
          {ht(o.min_order_ht)&&<li>Minimum de commande : {ht(o.min_order_ht)}</li>}
          {ht(o.fixed_pack_ht)&&<li>Prix du pack : {ht(o.fixed_pack_ht)}</li>}
          {o.discount_pct!==null&&<li>Remise : {o.discount_pct} %</li>}
          {o.offer_conditions&&<li>{o.offer_conditions}</li>}
          {o.plv_commitment&&<li>PLV : {o.plv_commitment}</li>}
          {o.training_commitment&&<li>Formation : {o.training_commitment}</li>}
          {o.shipping_terms&&<li>Livraison : {o.shipping_terms}</li>}
          {o.valid_from&&<li>Valable à partir du {date.format(new Date(o.valid_from))}</li>}
          {o.valid_until&&<li>Valable jusqu’au {date.format(new Date(o.valid_until))}</li>}
        </ul>
        {(o.lines?.length??0)>0&&<ul className="mt-3 space-y-1 border-t pt-2">{o.lines?.map((l,i)=><li key={l.product_id+":"+i}>{l.product_name} : {l.paid_units} payées, {l.free_units} offertes{l.line_note&&" · "+l.line_note}</li>)}</ul>}
      </article>
    )}</div>}
    {products.length>0&&<div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{products.map((p,i)=>
      <article key={p.name+":"+i} className="rounded-xl border border-[#e2dbd0] p-4">
        {p.image_url&&<div className="mb-3 h-28 overflow-hidden rounded-lg bg-[#f7f2eb]"><ProductImage src={p.image_url} name={p.name} brand={brand.name} compact className="h-full w-full object-contain p-2"/></div>}
        <h3 className="text-sm font-bold text-[#142941]">{p.name}</h3>
        {(p.format||p.ean)&&<p className="mt-1 text-xs text-[#526878]">{[p.format,p.ean&&"EAN "+p.ean].filter(Boolean).join(" · ")}</p>}
        <p className="mt-2 text-sm font-semibold text-[#142941]">{ht(p.price_ht)??"Prix à confirmer"}</p>
        <p className="mt-1 text-xs text-[#526878]">Minimum : {p.min_qty} unité(s) · Multiple : {p.qty_step}</p>
        {p.tiers.length>0&&<p className="mt-1 text-xs text-[#526878]">{p.tiers.filter(tier=>ht(tier.price_ht)).map(tier=>tier.min_qty+" u. : "+ht(tier.price_ht)).join(" · ")}</p>}
        <RestrictedDraftAdd productId={productKey(p)}/>
      </article>
    )}</div>}
  </section>;
}

export function RestrictedCommercialPresentation({data,freight=[],initial={}}:{data:RestrictedPresentationData;freight?:FreightGroup[];initial?:CartQuantities}) {
  const discovery=data.discovery_brands.filter(b=>protectedBrands.has(b.slug));
  const others=data.discovery_brands.filter(b=>!protectedBrands.has(b.slug)&&b.slug!=="vog-protect");
  const counts=new Map<string,number>();
  for(const p of data.products)counts.set(productKey(p),(counts.get(productKey(p))??0)+1);
  const allowedBrands=new Set(data.brands.map(brand=>brand.slug).filter(slug=>!protectedBrands.has(slug)));
  const products:OfficineProduct[]=data.products.flatMap(p=>{
    const id=productKey(p);
    if(counts.get(id)!==1||!allowedBrands.has(p.brand_slug))return [];
    const candidate={...p,id};
    return priceChoices(candidate).length>0?[candidate]:[];
  });
  return <RestrictedDraftProvider products={products} brands={data.brands} freight={freight} initial={initial}><main id="contenu" className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-7">
    <header className="rounded-3xl bg-[#142941] p-6 text-white sm:p-9">
      <p className="text-xs font-bold uppercase tracking-widest text-[#efbf91]">TR1 PHARMA · Catalogue privé · officine</p>
      <h1 className="mt-2 text-3xl font-bold sm:text-4xl">{data.pharmacy.name}</h1>
      {data.pharmacy.city&&<p className="mt-1 text-sm">{data.pharmacy.city}</p>}
      <p className="mt-4 text-sm text-[#e1eaf0]">Explorez vos conditions, préparez une sélection et suivez le prochain palier de vos marques, sans compte ni engagement. Validité du lien : {date.format(new Date(data.expires_at))}.</p>
    </header>
    <nav aria-label="Aller à une marque" className="flex flex-wrap gap-2">
      {data.brands.map(b=><a key={b.slug} href={"#"+b.slug} className="rounded-lg border bg-white px-3 py-2 text-sm font-semibold text-[#142941]">{b.name}</a>)}
      <RestrictedDraftNav/>
      <a href="#k-beauty" className="rounded-lg border bg-white px-3 py-2 text-sm font-semibold text-[#142941]">K-beauty</a>
    </nav>
    <p className="text-sm text-[#526878]">Les prix et conditions sont indicatifs. La marque confirme les disponibilités et les conditions définitives.</p>
    <div id="produits" className="space-y-5 scroll-mt-24">{data.brands.map(b=><BrandConditions key={b.id} brand={b} products={data.products.filter(p=>p.brand_slug===b.slug)}/>)}</div>
    <RestrictedDraftSummary/>
    <section className="rounded-2xl border bg-white p-5">
      <h2 className="text-xl font-bold text-[#142941]">Vog Protect</h2>
      <Link href="/vitrine/vog-protect" className="mt-2 inline-flex text-sm font-semibold underline underline-offset-4">Consulter le catalogue et les tarifs de Vog Protect</Link>
    </section>
    <section id="k-beauty" className="scroll-mt-24 rounded-2xl border bg-white p-5">
      <h2 className="text-xl font-bold text-[#142941]">Cosmétiques coréens</h2>
      <p className="mt-2 text-sm text-[#526878]">Retrouvez les produits et les fiches dans la vitrine. Les conditions commerciales ne sont pas incluses dans cette présentation.</p>
      <div className="mt-3 flex flex-wrap gap-3">{discovery.map(b=><Link key={b.slug} href={"/vitrine/brands/"+b.slug} className="rounded-lg border px-3 py-2 text-sm font-semibold text-[#142941]">{b.name}</Link>)}</div>
    </section>
    {others.length>0&&<section className="rounded-2xl border bg-white p-5"><h2 className="text-xl font-bold text-[#142941]">Autres gammes à découvrir</h2><p className="mt-2 text-sm text-[#526878]">{others.map(b=>b.name).join(" · ")}. Conditions à confirmer auprès de TR1 PHARMA.</p></section>}
    <Link href="/vitrine#contact" className="inline-flex rounded-lg bg-[#142941] px-4 py-3 text-sm font-bold text-white">Contacter TR1 PHARMA</Link>
  </main></RestrictedDraftProvider>;
}
