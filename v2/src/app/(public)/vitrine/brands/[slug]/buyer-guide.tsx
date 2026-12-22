import Link from "next/link";
import {ArrowUpRight} from "lucide-react";
import {formatRecommendedRetailPrice} from "@/lib/public-catalogue";
import {storefrontName,storefrontFormat} from "../../storefront-products";
import type {CatalogueProduct} from "./brand-product-table";

import {guides} from "@/lib/catalogue/buyer-guides";
export function BuyerGuide({slug,products}:{slug:string;products:CatalogueProduct[]}){
 const guide=guides[slug];
 if(!guide)return null;
 const [audience,advice,selection]=guide;
 const picks=selection.flatMap(ean=>products.filter(p=>p.ean===ean&&p.requestable!==false));
 return <section aria-label="Conseils de référencement" className="mt-5 grid gap-5 rounded-2xl border border-[var(--catalogue-line)] bg-white p-5 text-sm leading-6 text-[var(--catalogue-muted)] md:grid-cols-[1fr_1.1fr_1.5fr] md:gap-7 md:p-6">
   <div><h2 className="mb-1 font-bold text-[var(--catalogue-ink)]">Pour quelle clientèle ?</h2><p>{audience}</p></div>
   <div><h2 className="mb-1 font-bold text-[var(--catalogue-ink)]">En rayon</h2><p>{advice}</p></div>
   {picks.length>0&&<div><h2 className="mb-1 font-bold text-[var(--catalogue-ink)]">Par où commencer ?</h2>
    {picks.map(p=>{
      const price=formatRecommendedRetailPrice(p.recommended_retail_ttc??p.observed_retail?.value);
      return <Link key={p.id} href={"/vitrine/brands/"+slug+"/produits/"+encodeURIComponent(p.id)} className="flex items-center justify-between gap-2 border-t border-[var(--catalogue-line)] py-2 leading-5 hover:underline">
       <span><strong className="font-semibold text-[var(--catalogue-ink)]">{storefrontName(p.name,p.ean,p.format)}</strong>
        <span className="block text-xs">{storefrontFormat(p.format)}{price&&" · "+price+" TTC "+(p.recommended_retail_ttc?"conseillé":"constaté")}</span>
       </span><ArrowUpRight size={16} className="shrink-0" aria-hidden="true"/>
      </Link>;
    })}
   </div>}
 </section>;
}
