import "server-only";
import {createServerSupabase} from "@/lib/supabase/server";
import {sanitizePublicProduct} from "@/lib/public-catalogue";
import {eligibility} from "@/lib/catalogue/implantation";
import {storefrontName,storefrontFormat} from "../storefront-products";
export async function orderDirectory(){
 const db=await createServerSupabase();
 if(!db)return null;
 const {data,error}=await db.rpc("public_catalogue_data");
 const catalog=data as {brands:{name:string;slug:string}[];products:unknown[]}|null;
 if(error||!catalog?.brands?.length||!catalog?.products?.length)return null;
 const items=catalog.products.flatMap(raw=>{
   const p=sanitizePublicProduct(raw),slug=p.brand_slug;
   const rule=eligibility(slug,p.ean,p.requestable);
   const brand=catalog.brands.find(b=>b.slug===slug)?.name;
   if(!rule||!brand)return [];
   return [{id:p.id,slug,brand,name:storefrontName(p.name,p.ean,p.format),ean:p.ean,format:storefrontFormat(p.format),photo:p.image_url,rule}];
 });
 return {db,items};
}
export type OrderProduct=NonNullable<Awaited<ReturnType<typeof orderDirectory>>>["items"][number];
