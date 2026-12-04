import {createServerSupabase} from "@/lib/supabase/server";
import Link from "next/link";
import styles from "../catalogue-design.module.css";
import {AllProductsGrid} from "./products-grid";
import type {ShopBrand,ShopProduct} from "../shop-header";
import {sanitizePublicProduct} from "@/lib/public-catalogue";
export const metadata={title:"Tous les produits | TR1 PHARMA",description:"Recherchez les références du catalogue professionnel TR1 PHARMA."};
export default async function AllProducts({searchParams}:{searchParams:Promise<{q?:string}>}){
 const {q}=await searchParams,db=await createServerSupabase();if(!db)throw new Error("Catalogue indisponible.");
 const {data,error}=await db.rpc("public_catalogue_data");if(error)throw new Error("Catalogue indisponible.");
 const c=(data as {brands?:ShopBrand[];products?:ShopProduct[]}|null)??{};
 const brands:ShopBrand[]=(c.brands??[]).map(b=>({id:b.id,name:b.name,slug:b.slug,description:b.description}));
 const products:ShopProduct[]=(c.products??[]).map(sanitizePublicProduct);
 return <main id="contenu" className={styles.page+" min-h-screen"}><div className={styles.shell}><nav aria-label="Fil d’Ariane" className="mb-4 text-xs font-semibold text-[#52675a]"><Link href="/vitrine">Catalogue</Link> / Tous les produits</nav><div className="rounded-2xl border border-[#dbe2d5] bg-[#eaf0e5] px-5 py-5 sm:px-8 sm:py-7"><p className={styles.brandTag}>Catalogue professionnel · Consultation libre</p><h1 className={styles.sectionTitle+" mt-2"}>Tous les produits</h1><p className="mt-2 text-sm leading-6 text-[#43574f]">Recherchez par nom ou code-barres et ajoutez des références à votre sélection. Vos tarifs sont disponibles via un lien privé dédié à votre officine.</p></div><AllProductsGrid key={q||""} products={products} brands={brands} initialQuery={q||""}/></div></main>;
}
