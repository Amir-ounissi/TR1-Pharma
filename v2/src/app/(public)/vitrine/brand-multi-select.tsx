"use client";

import {useState,type ReactNode} from "react";
import {X} from "lucide-react";

type ReferenceOption={id:string;name:string;brand:string;format:string|null;ean:string|null};
export type SelectableBrand={id:string;name:string;slug:string;description:string|null};
const searchable=(text:string)=>text.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();

export function BrandMultiSelect({
  brands,initialSlugs=[],products=[],initialProductIds=[],children,
}:{
  brands:SelectableBrand[];
  initialSlugs?:string[];
  products?:ReferenceOption[];
  initialProductIds?:string[];
  children?:ReactNode;
}){
 const [selected,setSelected]=useState(initialSlugs.filter(slug=>brands.some(brand=>brand.slug===slug)));
 const [picked,setPicked]=useState(initialProductIds);
 const [query,setQuery]=useState("");
 const [expanded,setExpanded]=useState(!initialSlugs.length);
 const chosenBrands=brands.filter(brand=>selected.includes(brand.slug));
 const names=new Map(brands.map(brand=>[brand.slug,brand.name]));
 const chosen=products.filter(product=>picked.includes(product.id)&&selected.includes(product.brand));
 const term=searchable(query.trim());
 const matches=term.length>=2?products.filter(product=>!picked.includes(product.id)&&searchable([product.name,product.ean,product.format,names.get(product.brand)].filter(Boolean).join(" ")).includes(term)).slice(0,8):[];
 const toggle=(slug:string)=>{
   const active=selected.includes(slug);
   setSelected(current=>active?current.filter(x=>x!==slug):[...current,slug]);
   if(active)setPicked(current=>current.filter(id=>!products.some(product=>product.id===id&&product.brand===slug)));
 };
 const choose=(product:ReferenceOption)=>{
   if(picked.length>=20)return;
   setPicked(current=>current.includes(product.id)?current:[...current,product.id]);
   setSelected(current=>current.includes(product.brand)?current:[...current,product.brand]);
   setQuery("");
 };
 return <div>
   {chosenBrands.length>0&&<div className="rounded-xl border border-[var(--catalogue-line)] bg-[var(--catalogue-surface)] px-3 py-2.5">
     <p className="text-xs font-bold text-[var(--catalogue-ink)]">Votre demande</p>
     <p className="mt-1 break-words text-sm text-[var(--catalogue-muted)]">{chosenBrands.map(brand=>brand.name).join(" · ")}</p>
     {chosen.length>0&&<ul className="mt-1 grid gap-1">{chosen.map(product=><li key={product.id} className="flex items-center justify-between gap-2 text-xs text-[var(--catalogue-muted)]">
       <span className="min-w-0 break-words">{product.name}</span>
       <input type="hidden" name="implantation_product_id" value={product.id}/>
       <button type="button" className="grid h-8 w-8 shrink-0 place-items-center rounded-lg hover:bg-[#e3ece1]" aria-label={"Retirer "+product.name+" de la demande"} onClick={()=>setPicked(current=>current.filter(id=>id!==product.id))}><X size={15} aria-hidden="true"/></button>
     </li>)}</ul>}
   </div>}
   {children}
   <details open={expanded} onToggle={event=>setExpanded(event.currentTarget.open)} className="mt-3 rounded-lg border border-[var(--catalogue-line)] px-3">
     <summary className="min-h-10 cursor-pointer py-2.5 text-sm font-bold text-[var(--catalogue-ink)]">{chosenBrands.length?"Modifier les marques ou références":"Choisir les marques qui vous intéressent"}</summary>
     <fieldset className="grid grid-cols-2 gap-1.5 pb-3 sm:grid-cols-3">
       <legend className="sr-only">Marques souhaitées</legend>
       {brands.map(brand=><label key={brand.id} className="flex min-h-10 min-w-0 items-center gap-2 rounded-lg border border-[var(--catalogue-line)] px-2 py-1.5 text-xs font-semibold text-[var(--catalogue-muted)] has-[:checked]:border-[var(--catalogue-control)] has-[:checked]:bg-[var(--catalogue-soft-accent)]">
         <input type="checkbox" className="h-4 w-4 shrink-0 accent-[var(--catalogue-ink)]" name="brand_slugs" value={brand.slug} checked={selected.includes(brand.slug)} onChange={()=>toggle(brand.slug)}/>
         <span className="min-w-0 break-words">{brand.name}</span>
       </label>)}
     </fieldset>
     {products.length>0&&<div className="border-t border-[var(--catalogue-line)] pb-3 pt-2">
       <label className="grid gap-1.5 text-xs font-semibold text-[var(--catalogue-muted)]">Rechercher une référence à joindre (facultatif)
         <input type="search" value={query} onChange={event=>setQuery(event.target.value)} onKeyDown={event=>{if(event.key==="Enter")event.preventDefault()}} placeholder="Produit, marque ou code-barres" className="min-h-11 rounded-lg border border-[var(--catalogue-control)] bg-white px-3 text-base font-normal sm:text-sm"/>
       </label>
       {term.length>=2&&<ul className="mt-2 grid gap-1">{matches.map(product=><li key={product.id}><button type="button" onClick={()=>choose(product)} disabled={chosen.length>=20} className="min-h-11 w-full rounded-lg border border-[var(--catalogue-line)] bg-white px-3 py-2 text-left text-xs hover:bg-[var(--catalogue-soft-accent)] disabled:opacity-50"><strong>{product.name}</strong> · {names.get(product.brand)}{product.format?" · "+product.format:""}</button></li>)}</ul>}
       {term.length>=2&&matches.length===0&&<p className="mt-2 text-xs">Aucune autre référence trouvée.</p>}
       {chosen.length>=20&&<p className="mt-2 text-xs">20 références maximum. Retirez-en une avant d’en joindre une autre.</p>}
     </div>}
   </details>
 </div>;
}
