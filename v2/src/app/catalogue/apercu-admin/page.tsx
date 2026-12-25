import {ownerPreviewInventory} from "@/lib/catalogue/account-inventory";
import {AccountShop} from "../account-shop";
export const dynamic="force-dynamic";
export const metadata={title:"Aperçu pharmacien · TR1 PHARMA",robots:{index:false,follow:false}};
export default async function OwnerCataloguePreview({searchParams}:{searchParams:Promise<{marque?:string;q?:string}>}){
 const source=await ownerPreviewInventory();
 const params=await searchParams;
 return <AccountShop preview key={source.key+params.marque+params.q} storeKey={source.key} pharmacy="Aperçu administrateur" data={source.data}
  initialBrand={source.data.brands.find(b=>b.slug===params.marque)?.slug??""} initialQuery={typeof params.q==="string"?params.q.slice(0,120):""}/>;
}
