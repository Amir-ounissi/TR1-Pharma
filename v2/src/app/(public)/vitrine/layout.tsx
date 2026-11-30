import {createServerSupabase} from "@/lib/supabase/server";
import {ShopHeader,type ShopBrand,type ShopProduct} from "./shop-header";
export default async function ShopLayout({children}:{children:React.ReactNode}){
 const db=await createServerSupabase();const result=db?await db.rpc("public_catalogue_data"):null;
 const data=(result?.data as {brands?:ShopBrand[];products?:ShopProduct[]}|null)??{};
 return <><ShopHeader brands={data.brands??[]} products={(data.products??[]).map(p=>({id:p.id,name:p.name,sku:p.sku,ean:p.ean,format:p.format,category:p.category,price_ht:p.price_ht,image_url:p.image_url,units_per_carton:p.units_per_carton,brand_slug:p.brand_slug,min_qty:p.min_qty,qty_step:p.qty_step,requestable:p.requestable,tiers:p.tiers}))}/>{children}</>;
}
