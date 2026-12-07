"use client";
import {ProductTikTokEvidence} from "@/components/catalogue/tiktok-visibility";
import {useMemo,useState} from "react";
import {useFavorites} from "../../shop-storage";
import type {ObservedRetailPrice} from "@/lib/public-catalogue";
import {ShopProductCard} from "../../shop-product-card";
import {storefrontName} from "../../storefront-products";
import styles from "../../catalogue-design.module.css";

export type CatalogueProduct={
 id:string;name:string;sku:string|null;ean:string|null;format:string|null;category:string|null;
 image_url:string|null;description?:string|null;benefits?:string|null;actives?:string|null;
 inci?:string|null;usage_advice?:string|null;precautions?:string|null;requestable?:boolean;recommended_retail_ttc?:number|null;observed_retail?:ObservedRetailPrice|null;
};
export const normalize=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
const featuredEans=["8809782555508","8809657114960","8809525249565","8809738316139","8809738310960"];
function rank(p:CatalogueProduct,slug:string){const i=slug==="beauty-of-joseon"?featuredEans.indexOf(p.ean||""):-1;return i>=0?i:10+(!p.image_url?2:0)+(p.requestable===false?4:0);}

export function BrandProductTable({products,slug,brandName}:{products:CatalogueProduct[];slug:string;brandName:string}){
 const [search,setSearch]=useState(""),[category,setCategory]=useState(""),[onlyFavorites,setOnlyFavorites]=useState(false);
 const {ids:favoriteIds,toggle}=useFavorites();
 const categories=useMemo(()=>Array.from(new Set(products.map(p=>p.category||"Autres références"))).sort((a,b)=>a.localeCompare(b,"fr")),[products]);
 const items=products.filter(p=>(!category||(p.category||"Autres références")===category)&&(!onlyFavorites||favoriteIds.includes(p.id))&&normalize([p.name,storefrontName(p.name,p.ean,p.format),p.ean,p.sku,p.format,p.category,p.benefits,p.actives].filter(Boolean).join(" ")).includes(normalize(search))).sort((a,b)=>rank(a,slug)-rank(b,slug)||a.name.localeCompare(b.name,"fr"));
 return <div className="mt-5 space-y-5">
  <div className="rounded-2xl border border-[var(--catalogue-line)] bg-white p-4 shadow-sm"><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr]"><label className="grid gap-1 text-xs font-bold">Rechercher un produit ou EAN<input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Nom, EAN, format…" className="min-h-12 rounded-xl border border-[var(--catalogue-line)] px-3 text-sm font-normal"/></label><label className="grid gap-1 text-xs font-bold">Famille<select value={category} onChange={e=>setCategory(e.target.value)} className="min-h-12 rounded-xl border border-[var(--catalogue-line)] bg-white px-3 text-sm font-normal"><option value="">Toutes</option>{categories.map(c=><option key={c}>{c}</option>)}</select></label></div><div className="mt-3 flex flex-wrap gap-1.5">{["",...categories].map(c=><button key={c} type="button" onClick={()=>setCategory(c)} aria-pressed={category===c} className={"rounded-full border px-3 py-2 text-xs "+(category===c?"border-[#31576a] bg-[var(--catalogue-surface)] font-semibold":"border-[var(--catalogue-line)]")}>{c||"Tout voir"}</button>)}</div><div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-3 text-xs text-[var(--catalogue-muted)]"><span>{items.length} / {products.length} références</span><label className="flex items-center gap-2"><input type="checkbox" checked={onlyFavorites} onChange={e=>setOnlyFavorites(e.target.checked)}/> Favoris</label></div></div>
  <div className={styles.shopProductGrid}>{items.map(p=><ShopProductCard key={p.id} product={p} slug={slug} brand={brandName} eyebrow={p.category} favorite={favoriteIds.includes(p.id)} onToggle={()=>toggle(p.id)}>
    <details className="mt-2 text-xs text-[var(--catalogue-muted)]"><summary className="cursor-pointer font-medium underline underline-offset-2">Détails techniques</summary><div className="mt-2 space-y-2">{(p.ean||p.sku)&&<p>EAN / référence : {p.ean||p.sku}</p>}{[["Présentation",p.description],["Bénéfices",p.benefits],["Actifs",p.actives],["Composition / INCI",p.inci],["Utilisation",p.usage_advice],["Précautions",p.precautions]].filter(([,v])=>Boolean(v)).map(([label,value])=><div key={label}><p className="font-bold">{label}</p><p className="whitespace-pre-line leading-5">{value}</p></div>)}<ProductTikTokEvidence slug={slug} ean={p.ean}/></div></details>
  </ShopProductCard>)}</div>
  {!items.length&&<div className="rounded-xl border bg-white p-8 text-center text-sm">Aucune référence ne correspond à votre recherche. <button type="button" onClick={()=>{setSearch("");setCategory("");setOnlyFavorites(false);}} className="font-bold underline">Réinitialiser</button></div>}
 </div>;
}
