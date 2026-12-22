import Link from "next/link";
import {ArrowUpRight} from "lucide-react";
import {formatRecommendedRetailPrice} from "@/lib/public-catalogue";
import {storefrontName,storefrontFormat} from "../../storefront-products";
import type {CatalogueProduct} from "./brand-product-table";

const guides:Record<string,[string,string,string[]]>={
 "beauty-of-joseon":["Les clientes qui cherchent un solaire visage ou un premier sérum coréen.","Placez le solaire près des soins de jour. Ajoutez le sérum si la demande porte aussi sur l’éclat.",["8809782555508","8809657114960"]],
 biodance:["Les clientes qui veulent tester un masque hydrogel à l’unité.","Démarrez avec deux sachets côte à côte. Comparez les ventes à l’unité avant d’élargir aux sérums.",["8809937361718","8809937361725"]],
 "dr-althea":["Les clientes qui recherchent une crème de soin pour peau sensible.","Regroupez les deux crèmes au rayon hydratation. L’équipe pourra faire comparer leurs textures.",["8809447256221","8809447256795"]],
 cosrx:["Les clientes qui connaissent déjà les soins à la mucine d’escargot.","Réunissez l’essence et la crème pour rendre les deux étapes de la routine faciles à repérer.",["8809416470009","8809416470016"]],
 medicube:["Les clientes qui hésitent entre un soin en disques et un sérum ciblé.","Présentez un format par geste. Vérifiez les demandes en rayon avant de multiplier les variantes de pads.",["8800256114665","8800256108053"]],
 mayilor:["Les personnes aux cheveux texturés qui cherchent une routine solide.","Associez le shampoing et la crème coiffante. Montrez le mécanisme de recharge à l’équipe.",["3770038810014","3770038810007"]],
 "mel-uniq":["Les clientes à la peau riche en mélanine qui demandent un soin pour les taches.","Présentez le sérum avec la poudre de mixologie. Prévoyez une démonstration du mélange au comptoir.",["3770038951410","3770038951427"]],
 bloomster:["Les clients qui demandent des compléments à base de champignons.","Commencez par deux espèces distinctes et indiquez la durée de chaque boîte en rayon.",["3770019227329","3770034273035"]],
 vitalora:["Les clients qui viennent renouveler leurs compléments du quotidien.","Comparez les dosages et les durées des boîtes avec les références déjà présentes en micronutrition.",["3770034273066","3770034273127"]],
 noto:["Les clients qui utilisent un shampoing sec entre deux lavages.","Présentez les deux teintes ensemble au rayon capillaire. Distinguez clairement cheveux clairs et cheveux foncés.",["3770019227305","3770019227312"]],
 "vk-swiss":["Les clients qui recherchent des compléments à base de plantes ayurvédiques.","Présentez les deux plantes séparément. Signalez la présence de ghee à l’équipe pour le conseil au comptoir.",["7629999810969","7629999601949"]],
};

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
