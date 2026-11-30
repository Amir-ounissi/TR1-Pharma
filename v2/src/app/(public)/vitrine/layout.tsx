import {createServerSupabase} from "@/lib/supabase/server";
import {ShopHeader,type ShopBrand,type ShopProduct} from "./shop-header";
export default async function ShopLayout({children}:{children:React.ReactNode}){
 const db=await createServerSupabase();const result=db?await db.rpc("public_catalogue_data"):null;
 const data=(result?.data as {brands?:ShopBrand[];products?:ShopProduct[]}|null)??{};
 return <><ShopHeader brands={data.brands??[]} products={data.products??[]}/>{children}</>;
}
