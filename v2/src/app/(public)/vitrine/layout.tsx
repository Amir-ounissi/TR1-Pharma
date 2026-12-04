import {createServerSupabase} from "@/lib/supabase/server";
import {ShopHeader,type ShopBrand,type ShopProduct} from "./shop-header";
import {sanitizePublicProduct} from "@/lib/public-catalogue";
export default async function ShopLayout({children}:{children:React.ReactNode}){
 const db=await createServerSupabase(),result=db?await db.rpc("public_catalogue_data"):null;
 const data=(result?.data as {brands?:ShopBrand[];products?:ShopProduct[]}|null)??{};
 const products:ShopProduct[]=(data.products??[]).map(sanitizePublicProduct);
 return <><ShopHeader brands={data.brands??[]} products={products}/>{children}</>;
}
