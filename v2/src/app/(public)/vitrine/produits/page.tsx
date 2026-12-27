import {createServerSupabase} from "@/lib/supabase/server";
import Link from "next/link";
import {includeVog} from "../vog-protect/public-index";
import styles from "../catalogue-design.module.css";
import {AllProductsGrid} from "./products-grid";
import type {ShopBrand,ShopProduct} from "../shop-header";
import {ArrowRight} from "lucide-react";
import {ProductImage} from "../product-image";
import {storefrontFeatured,storefrontName} from "../storefront-products";
import {ImplantationLink} from "../implantation-link";
import {implantationObjectives} from "../implantation-objectives";
import {sanitizePublicProduct} from "@/lib/public-catalogue";
import {catalogueUniverses,catalogueUniverseFor,isCatalogueUniverse} from "../catalogue-universes";
function BeautyIntro({products,brands}:{products:ShopProduct[];brands:ShopBrand[]}){
 const names=new Map(brands.map(brand=>[brand.slug,brand.name]));
 const shelf=storefrontFeatured(products).filter(product=>product.image_url&&product.requestable!==false).slice(0,3);
 return <section aria-labelledby="tr1-kbeauty-title">
   <div className="grid items-center gap-5 rounded-3xl border border-[var(--catalogue-line)] bg-[var(--catalogue-surface)] p-4 sm:p-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-8 lg:p-8">
     <div>
       <p className={styles.brandTag}>TR1 PHARMA · Officine</p>
       <h1 id="tr1-kbeauty-title" className={styles.sectionTitle+" mt-2"}>La K-beauty dans votre officine</h1>
       <p className="mt-3 max-w-md text-sm leading-6 text-[var(--catalogue-muted)]">Choisissez les soins coréens adaptés à votre clientèle. TR1 vous accompagne de la sélection au suivi des ventes, en passant par la formation de l’équipe.</p>
       <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
         <a href="#tr1-produits-resultats" className={styles.primary}>Voir les produits <ArrowRight size={16} aria-hidden="true"/></a>
         <ImplantationLink className="inline-flex min-h-11 items-center text-sm font-semibold text-[var(--catalogue-ink)] underline underline-offset-4"/>
       </div>
     </div>
     {shelf.length>0&&<ul className="grid grid-cols-3 gap-2 sm:gap-3" aria-label="À découvrir dans le catalogue">
       {shelf.map(product=>{
         const name=storefrontName(product.name,product.ean,product.format);
         const brand=names.get(product.brand_slug);
         return <li key={product.id} className="min-w-0">
           <Link href={"/vitrine/brands/"+product.brand_slug+"/produits/"+encodeURIComponent(product.id)} className="block h-full overflow-hidden rounded-xl border border-[var(--catalogue-line)] bg-white hover:border-[var(--catalogue-focus)]">
             <div className="aspect-square bg-[var(--catalogue-media)] p-2 sm:p-3"><ProductImage productId={product.id} src={product.image_url} name={name} brand={brand} className="h-full w-full object-contain"/></div>
             <div className="px-2 py-2 sm:px-3"><p className="text-[11px] text-[var(--catalogue-muted)]">{brand}</p><p className="line-clamp-2 text-xs font-semibold leading-4 text-[var(--catalogue-ink)] sm:text-sm">{name}</p></div>
           </Link>
         </li>;
       })}
     </ul>}
   </div>
   <div className="mt-4 sm:mt-5">
     <h2 className="mb-2 text-sm font-bold text-[var(--catalogue-ink)]">Quel est votre objectif ?</h2>
     <ul className="grid gap-2 sm:grid-cols-3 sm:gap-3">
       {implantationObjectives.map(objective=><li key={objective.id} className="min-w-0">
         <Link href={"/vitrine?objectif="+objective.id+"#contact"} className="flex h-full items-center justify-between gap-3 rounded-xl border border-[var(--catalogue-line)] bg-white px-3 py-2.5 text-[var(--catalogue-ink)] hover:border-[var(--catalogue-focus)] sm:px-4">
           <span><strong className="block text-sm">{objective.title}</strong><span className="mt-0.5 block text-xs leading-5 text-[var(--catalogue-muted)]">{objective.detail}</span></span><ArrowRight size={16} className="shrink-0" aria-hidden="true"/>
         </Link>
       </li>)}
     </ul>
   </div>
 </section>;
}
export const metadata={title:"Tous les produits | TR1 PHARMA",description:"Recherchez les références du catalogue professionnel TR1 PHARMA."};
export default async function AllProducts({searchParams}:{searchParams:Promise<{q?:string;univers?:string}>}){
 const {q,univers}=await searchParams,db=await createServerSupabase();if(!db)throw new Error("Catalogue indisponible.");
 const {data,error}=await db.rpc("public_catalogue_data");if(error)throw new Error("Catalogue indisponible.");
 const c=(data as {brands?:ShopBrand[];products?:ShopProduct[]}|null)??{};
 const universe=isCatalogueUniverse(univers)?univers:"";
 const universeName=catalogueUniverses.find(item=>item.value===universe)?.label;
 const brands:ShopBrand[]=(c.brands??[]).filter(brand=>!universe||catalogueUniverseFor(brand.slug)===universe).map(b=>({id:b.id,name:b.name,slug:b.slug,description:b.description}));
 const products:ShopProduct[]=(c.products??[]).filter(product=>!universe||catalogueUniverseFor(product.brand_slug)===universe).map(sanitizePublicProduct);
 if(!universe||universe==="supplies")includeVog(brands,products);
 return <main id="contenu" className={styles.page+" min-h-screen"}>
 <div className={styles.shell}>
   <nav aria-label="Fil d’Ariane" className="mb-3 text-xs font-semibold text-[var(--catalogue-muted)]"><Link href="/vitrine">Catalogue</Link> / {universeName||"Tous les produits"}</nav>
   {universe==="beauty"?<BeautyIntro products={products} brands={brands}/>:<div className={styles.shopListingIntro}>
     <p className={styles.brandTag}>Catalogue professionnel · Consultation libre</p>
     <h1 className={styles.sectionTitle+" mt-2"}>{universeName||"Tous les produits"}</h1>
     <p className="mt-2 text-sm leading-6 text-[var(--catalogue-muted)]">Comparez les gammes sans compte, puis demandez les conditions pour votre officine.</p>
   </div>}
   <nav className={styles.categories+" mt-4"} aria-label="Filtrer les produits par univers">
     {[{value:"",label:"Tous les produits"},...catalogueUniverses].map(item=><Link className={styles.category} key={item.value} href={"/vitrine/produits"+(item.value?"?univers="+item.value:"")} aria-current={universe===item.value?"true":undefined}>{item.label}</Link>)}
   </nav>
   <AllProductsGrid key={universe+":"+(q||"")} products={products} brands={brands} initialQuery={q||""}/>
 </div></main>;
}
