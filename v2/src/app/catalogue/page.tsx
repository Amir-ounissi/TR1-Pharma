import Link from "next/link";
import {accountInventory} from "@/lib/catalogue/account-inventory";
import {AccountShop} from "./account-shop";
export const dynamic="force-dynamic";
export const metadata={title:"Catalogue officine | TR1 PHARMA",robots:{index:false,follow:false}};
export default async function PharmacyShop({searchParams}:{searchParams:Promise<{marque?:string;q?:string}>}){
 const source=await accountInventory();
 if(!source)return <section className="rounded-2xl bg-white p-8">
  <h1 className="text-xl font-bold">Compte à rattacher à une officine</h1>
  <p className="my-4">Contactez TR1 pour activer votre accès professionnel.</p>
  <Link href="/vitrine#contact" className="underline">Contacter TR1</Link>
 </section>;
 const params=await searchParams;
 return <AccountShop key={source.key+params.marque+params.q} storeKey={source.key} pharmacy={source.pharmacy} data={source.data}
   initialBrand={source.data.brands.find(b=>b.slug===params.marque)?.slug??""} initialQuery={typeof params.q==="string"?params.q.slice(0,120):""}/>;
}
