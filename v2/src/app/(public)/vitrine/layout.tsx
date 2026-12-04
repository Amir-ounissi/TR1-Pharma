import {createServerSupabase} from "@/lib/supabase/server";
import {ShopHeader,type ShopBrand,type ShopProduct} from "./shop-header";
export default async function ShopLayout({children}:{children:React.ReactNode}){
 const db=await createServerSupabase(),result=db?await db.rpc("public_catalogue_data"):null;
 const data=(result?.data as {brands?:ShopBrand[];products?:ShopProduct[]}|null)??{};
 const products=(data.products??[]).map(p=>({id:p.id,name:p.name,sku:p.sku,ean:p.ean,format:p.format,category:p.category,image_url:p.image_url,description:p.description,benefits:p.benefits,actives:p.actives,inci:p.inci,usage_advice:p.usage_advice,precautions:p.precautions,requestable:p.requestable,brand_slug:p.brand_slug}));
 return <><ShopHeader brands={data.brands??[]} products={products}/>{children}</>;
}
