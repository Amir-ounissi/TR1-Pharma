import {createServerSupabase} from "@/lib/supabase/server";
import Link from "next/link";
import styles from "../catalogue-design.module.css";
import {AllProductsGrid} from "./products-grid";
import type {ShopBrand,ShopProduct} from "../shop-header";
import {sanitizePublicProduct} from "@/lib/public-catalogue";
import {catalogueUniverses,catalogueUniverseFor,isCatalogueUniverse} from "../catalogue-universes";
export const metadata={title:"Tous les produits | TR1 PHARMA",description:"Recherchez les références du catalogue professionnel TR1 PHARMA."};
export default async function AllProducts({searchParams}:{searchParams:Promise<{q?:string;univers?:string}>}){
 const {q,univers}=await searchParams,db=await createServerSupabase();if(!db)throw new Error("Catalogue indisponible.");
 const {data,error}=await db.rpc("public_catalogue_data");if(error)throw new Error("Catalogue indisponible.");
 const c=(data as {brands?:ShopBrand[];products?:ShopProduct[]}|null)??{};
 const universe=isCatalogueUniverse(univers)?univers:"";
 const universeName=catalogueUniverses.find(item=>item.value===universe)?.label;
 const brands:ShopBrand[]=(c.brands??[]).filter(brand=>!universe||catalogueUniverseFor(brand.slug)===universe).map(b=>({id:b.id,name:b.name,slug:b.slug,description:b.description}));
 const products:ShopProduct[]=(c.products??[]).filter(product=>!universe||catalogueUniverseFor(product.brand_slug)===universe).map(sanitizePublicProduct);
 return <main id="contenu" className={styles.page+" min-h-screen"}>
 <div className={styles.shell}>
   <nav aria-label="Fil d’Ariane" className="mb-3 text-xs font-semibold text-[#52675a]"><Link href="/vitrine">Catalogue</Link> / {universeName||"Tous les produits"}</nav>
   <div className={styles.shopListingIntro}>
     <p className={styles.brandTag}>Catalogue professionnel · Consultation libre</p>
     <h1 className={styles.sectionTitle+" mt-2"}>{universeName||"Tous les produits"}</h1>
     <p className="mt-2 text-sm leading-6 text-[#43574f]">Ajoutez vos références à une sélection multimarque. Les tarifs d’achat sont accessibles via votre lien privé officine.</p>
   </div>
   <nav className={styles.categories+" mt-4"} aria-label="Filtrer les produits par univers">
     {[{value:"",label:"Tous les produits"},...catalogueUniverses].map(item=><Link className={styles.category} key={item.value} href={"/vitrine/produits"+(item.value?"?univers="+item.value:"")} aria-current={universe===item.value?"true":undefined}>{item.label}</Link>)}
   </nav>
   <AllProductsGrid key={universe+":"+(q||"")} products={products} brands={brands} initialQuery={q||""}/>
 </div></main>;
}
