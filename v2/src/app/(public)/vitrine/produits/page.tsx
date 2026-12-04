import {createServerSupabase} from "@/lib/supabase/server";
import {AllProductsGrid} from "./products-grid";
import type {ShopBrand,ShopProduct} from "../shop-header";
export const metadata={title:"Tous les produits | TR1 PHARMA",description:"Recherchez les références du catalogue professionnel TR1 PHARMA."};
export default async function AllProducts({searchParams}:{searchParams:Promise<{q?:string}>}){
 const {q}=await searchParams,db=await createServerSupabase();if(!db)throw new Error("Catalogue indisponible.");
 const {data,error}=await db.rpc("public_catalogue_data");if(error)throw new Error("Catalogue indisponible.");
 const c=(data as {brands?:ShopBrand[];products?:ShopProduct[]}|null)??{};
 const products:ShopProduct[]=(c.products??[]).map(p=>({id:p.id,name:p.name,sku:p.sku,ean:p.ean,format:p.format,category:p.category,image_url:p.image_url,description:p.description,benefits:p.benefits,actives:p.actives,inci:p.inci,usage_advice:p.usage_advice,precautions:p.precautions,requestable:p.requestable,brand_slug:p.brand_slug}));
 return <main id="contenu" className="min-h-screen bg-[#fbfaf7] text-[#253e37]"><div className="mx-auto max-w-[1360px] px-4 py-7 sm:px-8"><p className="text-xs font-semibold uppercase tracking-widest text-[#8a6651]">Catalogue professionnel</p><h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Tous les produits</h1><p className="mt-2 text-sm text-[#64747c]">Explorez toutes les marques et composez votre assortiment.</p><AllProductsGrid products={products} brands={c.brands??[]} initialQuery={q||""}/></div></main>;
}
