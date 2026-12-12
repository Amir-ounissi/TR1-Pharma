import {RestrictedDraftProvider} from "./restricted-draft-cart";
import {OfficineBoutique} from "./officine-boutique";
import {restrictedCommercialInventory,type RestrictedPresentationData} from "@/lib/catalogue/restricted-commercial-inventory";
import type {CartQuantities,FreightGroup} from "@/lib/catalogue/officine-cart";
import type {RestrictedRequestAction} from "@/lib/catalogue/restricted-request";

export type {PresentationBrand,RestrictedPresentationData} from "@/lib/catalogue/restricted-commercial-inventory";

const date=new Intl.DateTimeFormat("fr-FR",{dateStyle:"long",timeZone:"Europe/Paris"});
export function RestrictedCommercialPresentation({data,freight=[],initial={},publicProducts=[],storageKey,requestAction}:{
  data:RestrictedPresentationData;freight?:FreightGroup[];initial?:CartQuantities;publicProducts?:unknown[];
  storageKey?:string;requestAction?:RestrictedRequestAction;
}) {
  const inventory=restrictedCommercialInventory(data,freight,publicProducts);
  const {products,brands,merchandisingBrands,freight:localFreight,purchaseItems,discoveryItems,vogItems,vogSnapshot}=inventory;
  return <RestrictedDraftProvider key={storageKey} products={products} brands={brands} freight={localFreight} initial={initial}
    storageKey={storageKey} expiresAt={data.expires_at} requestAction={requestAction}>
    <OfficineBoutique pharmacy={data.pharmacy} expiresLabel={date.format(new Date(data.expires_at))} brands={merchandisingBrands}
      purchaseItems={purchaseItems} discoveryItems={discoveryItems} vogItems={vogItems} vogSnapshot={vogSnapshot}/>
  </RestrictedDraftProvider>;
}
