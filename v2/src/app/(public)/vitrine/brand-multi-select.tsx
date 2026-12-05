"use client";

import {useState} from "react";
import {ArrowUpRight,Check,X} from "lucide-react";
import Link from "next/link";
import {BrandLogo} from "./brand-visuals";

type ReferenceOption={id:string;name:string;brand:string;format:string|null;ean:string|null};
const searchable=(text:string)=>text.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
export type SelectableBrand={id:string;name:string;slug:string;description:string|null};

const brandMeta:Record<string,{category:string}>={
  "beauty-of-joseon":{category:"K-beauty · Soins visage"},
  biodance:{category:"K-beauty · Masques & soins"},
  "dr-althea":{category:"K-beauty · Dermocosmétique"},
  medicube:{category:"K-beauty · Skin care"},
  cosrx:{category:"K-beauty · Soins du visage"},
  bloomster:{category:"Micronutrition · Champignons"},
  vitalora:{category:"Micronutrition · Compléments"},
  noto:{category:"Bien-être · Douleur, stress & sommeil"},
  "vk-swiss":{category:"Compléments alimentaires"},
};

export function BrandMultiSelect({
  brands,
  initialSlugs=[],
  products=[],
  initialProductIds=[],
}:{
  brands:SelectableBrand[];
  initialSlugs?:string[];
  products?:ReferenceOption[];
  initialProductIds?:string[];
}){
  const [selected,setSelected]=useState<string[]>(initialSlugs.filter(slug=>brands.some(b=>b.slug===slug)));
  const [picked,setPicked]=useState(initialProductIds);
  const [query,setQuery]=useState("");
  const toggle=(slug:string)=>{
    const active=selected.includes(slug);
    setSelected(current=>active?current.filter(x=>x!==slug):[...current,slug]);
    if(active)setPicked(current=>current.filter(id=>!products.some(product=>product.id===id&&product.brand===slug)));
  };
  const names=new Map(brands.map(brand=>[brand.slug,brand.name]));
  const chosen=products.filter(product=>picked.includes(product.id)&&selected.includes(product.brand));
  const term=searchable(query.trim());
  const matches=term.length>=2?products.filter(product=>!picked.includes(product.id)&&searchable([product.name,product.ean,product.format,names.get(product.brand)].filter(Boolean).join(" ")).includes(term)).slice(0,8):[];
  const choose=(product:ReferenceOption)=>{
    if(picked.length>=20)return;
    setPicked(current=>current.includes(product.id)?current:[...current,product.id]);
    setSelected(current=>current.includes(product.brand)?current:[...current,product.brand]);
    setQuery("");
  };

  const renderBrand=(brand:SelectableBrand)=>{
        const meta=brandMeta[brand.slug]??{category:"Sélection officinale"};
        const active=selected.includes(brand.slug);
        return <div key={brand.id} className="flex flex-col gap-2">
        <label
          className={`group relative flex min-h-[112px] cursor-pointer items-center gap-3 overflow-hidden rounded-2xl border p-4 transition duration-200 focus-within:ring-2 focus-within:ring-[#d79b69] ${active?"border-[#244a60] bg-[#edf3f3] shadow-[0_6px_20px_rgba(20,41,65,0.08)]":"border-[#e1e7e8] bg-white hover:-translate-y-0.5 hover:border-[#b8c8ce] hover:shadow-[0_8px_22px_rgba(20,41,65,0.06)]"}`}
        >
          <input
            type="checkbox"
            name="brand_slugs"
            value={brand.slug}
            checked={active}
            onChange={()=>toggle(brand.slug)}
            className="peer sr-only"
          />
          <span className="flex h-12 w-28 shrink-0 items-center justify-center rounded-xl border border-[#e8ebe6] bg-[#fbfaf7] px-2">
            <BrandLogo slug={brand.slug} name={brand.name} compact/>
          </span>
          <span className="min-w-0 flex-1 pr-4">
            <span className="block text-[9px] font-extrabold uppercase tracking-[0.1em] text-[#a66a43]">{meta.category}</span>
            <span className="mt-1 block text-[14px] font-extrabold tracking-tight text-[#142941]">{brand.name}</span>
            <span className="mt-1 block text-[11px] leading-4 text-[#74838b]">{brand.description||"Présentation et étude de référencement"}</span>
          </span>
          <span className={`absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full border transition ${active?"border-[#17354c] bg-[#17354c] text-white":"border-[#cbd6da] bg-white text-transparent"}`}>
            <Check size={12} strokeWidth={3}/>
          </span>
          <span className="sr-only">{active?"Sélectionnée":"Non sélectionnée"}</span>
        </label>
        <Link href={"/vitrine/brands/"+encodeURIComponent(brand.slug)+"#assortiment"} target="_blank" rel="noopener noreferrer" aria-label={"Consulter les produits de "+brand.name+" (nouvel onglet)"} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#cbd6da] bg-white px-3 text-xs font-bold text-[#31576a] hover:bg-[#edf3f3]">Consulter les produits <ArrowUpRight size={14}/></Link>
        </div>;
  };

  return <fieldset className="mt-5">
    <legend className="sr-only">Marques souhaitées</legend>
    {products.length>0&&<div className="mt-4 rounded-xl border border-[#dbe3da] bg-[#f6f8f3] p-4 mb-4">
      {chosen.length>0&&<div className="mb-3">
        <p className="mb-2 text-sm font-bold text-[#264b3a]">Références jointes à la demande</p>
        <ul className="flex flex-wrap gap-2">{chosen.map(product=><li key={product.id} className="flex max-w-full items-center gap-2 rounded-xl border border-[#dbe3da] bg-white py-1 ps-3 pe-1 text-xs text-[#254638]">
          <span className="min-w-0 break-words"><span className="font-bold">{names.get(product.brand)}</span> · {product.name}</span>
          <input type="hidden" name="implantation_product_id" value={product.id}/>
          <button type="button" className="grid h-9 w-9 shrink-0 place-items-center rounded-lg hover:bg-[#edf2eb]" aria-label={"Retirer "+product.name+" de la demande"} onClick={()=>setPicked(current=>current.filter(id=>id!==product.id))}><X size={15} aria-hidden="true"/></button>
        </li>)}</ul>
      </div>}
      <details>
        <summary className="cursor-pointer text-sm font-bold text-[#264b3a]">{chosen.length?"Préciser d’autres références":"Préciser des références (facultatif)"}</summary>
        <label className="mt-3 grid gap-2 text-xs font-semibold">Rechercher une référence à joindre
          <input type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Produit, marque ou code-barres" className="min-h-11 rounded-lg border border-[#cbd6ca] bg-white px-3 text-base font-normal sm:text-sm"/>
        </label>
        {term.length>=2&&<ul className="mt-2 grid gap-1">{matches.map(product=><li key={product.id}><button type="button" onClick={()=>choose(product)} disabled={chosen.length>=20} className="min-h-11 w-full rounded-lg border border-[#dbe3da] bg-white px-3 py-2 text-left text-xs hover:bg-[#edf2eb] disabled:opacity-50"><strong>{product.name}</strong> · {names.get(product.brand)}{product.format?" · "+product.format:""}</button></li>)}</ul>}
        {term.length>=2&&matches.length===0&&<p className="mt-2 text-xs">Aucune autre référence trouvée.</p>}
        {chosen.length>=20&&<p className="mt-2 text-xs">20 références maximum. Retirez-en une avant d’en ajouter une autre.</p>}
      </details>
    </div>}
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {(initialSlugs.length?brands.filter(brand=>selected.includes(brand.slug)):brands).map(renderBrand)}
    </div>
    {initialSlugs.length>0&&brands.some(brand=>!selected.includes(brand.slug))&&<details className="mt-3 rounded-xl border border-[#dbe3da] bg-white p-3">
      <summary className="cursor-pointer text-sm font-bold text-[#264b3a]">Choisir d’autres marques</summary>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{brands.filter(brand=>!selected.includes(brand.slug)).map(renderBrand)}</div>
    </details>}
    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
      <p aria-live="polite" className="text-xs font-semibold text-[#536b79]">
        {selected.length===0?"Aucune marque sélectionnée":selected.length===1?"1 marque sélectionnée":`${selected.length} marques sélectionnées`}
      </p>
      <p className="text-[11px] text-[#87949b]">Vous pouvez sélectionner plusieurs marques.</p>
    </div>
  </fieldset>;
}
