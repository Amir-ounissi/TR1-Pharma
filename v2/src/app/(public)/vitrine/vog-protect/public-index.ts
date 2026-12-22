import "server-only";
import type {ShopBrand,ShopProduct} from "../shop-header";
import {vogProducts} from "./catalogue-data";

// Explicit public projection, independent of the access granted on the detail page.
export function includeVog(brands:ShopBrand[],products:ShopProduct[]){
 const brand_slug="vog-protect";
 brands.push({id:brand_slug,slug:brand_slug,name:"Vog Protect"});
 for(const {slug,name,ref,ean,category,family,photo} of vogProducts){
   products.push({id:slug,name,brand_slug,sku:ref,ean,image_url:photo,
     category:family||category,format:category==="Accueil"||category===family?null:category});
 }
}
