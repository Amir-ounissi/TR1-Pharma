import {cartCents,type ImplantationOffer,type OfficineProduct,type RateTier} from "./officine-cart";

// Althesia Catalogue 09/2026 p.3, cross-checked against the confirmed production trade-offer rows.
// These gifts apply to the stated same-SKU quantities; don't infer a repeating or retroactive offer.
const bloomsterCents:Record<string,number>={
  "3770019227343":2175,"3770019227336":2475,"3770034273141":1120,"3770019227329":2325,"3770034273035":1850,
};
export function bloomsterTiers(ean:string|null,product:OfficineProduct):RateTier[]{
  const base=ean?bloomsterCents[ean]:undefined;
  if(!base||product.brand_slug!=="bloomster"||cartCents(product.price_ht)!==base)return product.tiers;
  return [...product.tiers.filter(t=>t.min_qty!==6&&t.min_qty!==12),
    {min_qty:6,price_ht:base/100,free_qty:1,offerQuantity:true},
    {min_qty:12,price_ht:base/100,free_qty:3,offerQuantity:true}];
}

export const vkImplantationEans=["7629999810969","7629999601949","7629999608559","7629999637191","7629999731837","7629999149366"] as const;
export const vkEligibleEan=(ean:string|null|undefined)=>typeof ean==="string"&&vkImplantationEans.some(ref=>ref===ean);
export function vkImplantationOffer(products:ReadonlyArray<{id:string;ean:string|null}>):ImplantationOffer {
  const productIds=vkImplantationEans.flatMap(ean=>{
    const candidates=products.filter(p=>p.ean===ean);
    return candidates.length===1?[candidates[0].id]:[];
  });
  return {productIds:productIds.length===vkImplantationEans.length?productIds:[],minimumPaid:24,unitsPerReference:12,giftPerReference:1};
}

// Keep the five reviewed-for-presentation references enumerated by the existing private release;
// avoid bringing the other references flagged for regulatory review into the purchasable projection.
const notoReviewable=new Set(["3770019227558","3770019227572","3770019227565","3770019227305","3770019227312"]);
export function includedInPrivateNoto(ean:string|null,publicRequestable?:boolean):boolean {
  return ean!==null&&notoReviewable.has(ean)&&publicRequestable!==false;
}
