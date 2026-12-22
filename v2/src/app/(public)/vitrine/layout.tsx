import {createServerSupabase} from "@/lib/supabase/server";
import {ShopHeader,type ShopBrand,type ShopProduct} from "./shop-header";
import {sanitizePublicProduct} from "@/lib/public-catalogue";
import {includeVog} from "./vog-protect/public-index";
import styles from "./catalogue-design.module.css";
export default async function ShopLayout({children}:{children:React.ReactNode}){
 const db=await createServerSupabase(),result=db?await db.rpc("public_catalogue_data"):null;
 const data=(result?.data as {brands?:ShopBrand[];products?:ShopProduct[]}|null)??{};
 const brands:ShopBrand[]=(data.brands??[]).map(b=>({id:b.id,name:b.name,slug:b.slug,description:b.description}));
 const products:ShopProduct[]=(data.products??[]).map(sanitizePublicProduct);
 includeVog(brands,products);
 return <div className={styles.theme}><ShopHeader brands={brands} products={products.map(({id,name,sku,ean,format,category,image_url,brand_slug})=>({id,name,sku,ean,format,category,image_url,brand_slug}))}/>{children}</div>;
}
