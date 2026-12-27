import {createHash} from "node:crypto";
import {notFound} from "next/navigation";
import {salesBrandBook} from "@/lib/catalogue/sales-brand-book.server";
import {salesInventory} from "@/lib/catalogue/sales-inventory.server";
import {submitSalesOrder} from "./actions";
import {OfficineBoutique} from "@/components/catalogue/officine-boutique";
import {RestrictedDraftProvider} from "@/components/catalogue/restricted-draft-cart";

export const dynamic="force-dynamic";
export const metadata={
  title:"Catalogue commercial privé | TR1 PHARMA",
  robots:{index:false,follow:false,nocache:true},referrer:"no-referrer" as const,
};

export default async function SalesPage({params}:{params:Promise<{token:string}>}){
  const {token}=await params;
  const source=await salesInventory(token);
  if(!source)notFound();
  const {grant,permanent,inventory,pharmacy}=source;
  const sheets=salesBrandBook([...inventory.purchaseItems,...inventory.discoveryItems,...inventory.vogItems],inventory.freight);
  const key="tr1-sales:"+createHash("sha256").update("draft:"+token).digest("hex");
  const expires=permanent?null:new Intl.DateTimeFormat("fr-FR",{dateStyle:"long",timeZone:"Europe/Paris"}).format(new Date(grant.expires_at));
  return <RestrictedDraftProvider products={inventory.products} brands={inventory.brands}
    freight={inventory.freight} storageKey={key} expiresAt={grant.expires_at}
    salesPharmacies={grant.pharmacies} salesAction={submitSalesOrder.bind(null,token)}>
    <OfficineBoutique sales sheets={sheets} pharmacy={pharmacy} expiresLabel={expires}
      brands={inventory.merchandisingBrands} purchaseItems={inventory.purchaseItems}
      discoveryItems={inventory.discoveryItems} vogItems={inventory.vogItems} vogSnapshot={inventory.vogSnapshot}/>
  </RestrictedDraftProvider>;
}
