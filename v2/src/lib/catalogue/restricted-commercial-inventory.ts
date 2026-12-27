import "server-only";
import {readProductDuration} from "@/lib/catalogue/product-duration";
import {vogTechnicalDetails} from "@/lib/catalogue/vog-technical";
import {lookupProductComposition} from "@/lib/catalogue/product-composition";
import type {BoutiqueItem} from "@/components/catalogue/officine-boutique";
import {maskSchedule} from "./private-terms.server";
import {maskCodes,quantityRule} from "./implantation";
import {cartCents,priceChoices,type FreightGroup,type OfficineProduct,type OfficineBrand} from "@/lib/catalogue/officine-cart";
import {recommendedVkRetail,sanitizePublicProduct} from "@/lib/public-catalogue";
import {storefrontName,storefrontFormat} from "@/app/(public)/vitrine/storefront-products";
import {vogProducts,vogSnapshot,vogTiers} from "@/app/(public)/vitrine/vog-protect/catalogue-data";

import {bloomsterTiers,includedInPrivateNoto,vkEligibleEan,vkImplantationOffer} from "@/lib/catalogue/restricted-trade-rules";

type CommercialValue = number|string;
type PresentationTerms = {
  minimum_order_units: number|null;
  minimum_order_ht: CommercialValue|null;
  shipping_fee_ht: CommercialValue|null;
  free_shipping_from_ht: CommercialValue|null;
};
type PresentationOffer = {
  id: string;
  title: string;
  summary: string|null;
  min_distinct_references: number|null;
  min_units_per_reference: number|null;
  free_units_per_reference: number|null;
  min_total_paid_units: number|null;
  min_order_ht: CommercialValue|null;
  fixed_pack_ht: CommercialValue|null;
  discount_pct: CommercialValue|null;
  offer_conditions: string|null;
  plv_commitment: string|null;
  training_commitment: string|null;
  shipping_terms: string|null;
  valid_from: string|null;
  valid_until: string|null;
  lines: {product_id:string;product_name:string;paid_units:number;free_units:number;line_note:string|null}[];
};
export type PresentationBrand = OfficineBrand&{id:string;terms:PresentationTerms|null;offers:PresentationOffer[]};
type Product = {
  id?:string;brand_slug:string;name:string;ean:string|null;format:string|null;image_url:string|null;
  retail_ttc?:CommercialValue|null;vat_rate?:CommercialValue|null;
  price_ht:CommercialValue|null;min_qty:number;qty_step:number;
  tiers:{min_qty:number;price_ht:CommercialValue|null}[];
};
export type RestrictedPresentationData = {
  mode: "presentation_without_korean_terms";
  pharmacy: {name:string;city:string|null};
  expires_at: string;
  brands: PresentationBrand[];
  products: Product[];
  discovery_brands: {name:string;slug:string}[];
};


export type SalesPresentationData=Omit<RestrictedPresentationData,"mode">&{
  mode:"sales";includeVog:boolean;
};

const productKey=(p:Product)=>p.id??JSON.stringify([p.brand_slug,p.name,p.ean,p.format]);
const protectedBrands=new Set(["beauty-of-joseon","biodance","cosrx","dr-althea","medicube","abib","anua","arencia","celimax","round-lab","skin1004","sungboon-editor"]);


export function restrictedCommercialInventory(data:RestrictedPresentationData|SalesPresentationData,freight:FreightGroup[]=[],publicProducts:unknown[]=[]){
  const cleanPublic=publicProducts.map(sanitizePublicProduct).filter(p=>p.id&&p.name&&p.brand_slug);
  const byId=new Map(cleanPublic.map(p=>[p.id,p]));
  const includeVog=data.mode==="sales"?data.includeVog:true;
  const brands=data.mode==="sales"?data.brands:data.brands.filter(b=>!protectedBrands.has(b.slug));
  const names=new Map(brands.map(b=>[b.slug,b.name]));
  const counts=new Map<string,number>();
  for(const p of data.products)counts.set(productKey(p),(counts.get(productKey(p))??0)+1);
  const purchaseItems:BoutiqueItem[]=[];
  // Conflicting product summaries are not used in the professional technical sheet.
  const unresolvedEditorial=new Set(["3770019227329","3770034273127"]);
  const cartProducts:OfficineProduct[]=[];
  for(const p of data.products){
    const id=productKey(p),name=names.get(p.brand_slug);
    if(!name||counts.get(id)!==1)continue;
    const publicMatch=byId.get(id);
    const info=publicMatch?.brand_slug===p.brand_slug?publicMatch:undefined;
    if(p.brand_slug==="noto"&&!includedInPrivateNoto(p.ean,info?.requestable))continue;
    const image=info?.image_url||p.image_url||null;
    const vk=p.brand_slug==="vk-swiss"&&vkEligibleEan(p.ean);
    const cartProduct:OfficineProduct={...p,id,image_url:image,
      ...(vk?{min_qty:1,qty_step:1,tiers:[],retail_ttc:p.retail_ttc??recommendedVkRetail(p.ean)}:{})};
    cartProduct.tiers=bloomsterTiers(p.ean,cartProduct);
    if(data.mode==="sales"){
      const rule=quantityRule(p.brand_slug,p.ean);
      if(rule){
        cartProduct.min_qty=Math.max(cartProduct.min_qty,rule.min);
        cartProduct.qty_step=Math.max(cartProduct.qty_step,rule.step);
      }
      if(p.brand_slug==="biodance"&&maskCodes.includes(p.ean??"")&&cartProduct.min_qty===1&&cartProduct.qty_step===1){
        cartProduct.salesMask=true;
        if(!cartProduct.tiers.length)cartProduct.tiers=maskSchedule(cartCents(cartProduct.price_ht));
      }
    }
    const selectable=priceChoices(cartProduct).length>0;
    if(selectable)cartProducts.push(cartProduct);
    const display=readProductDuration(p.brand_slug,p.format,p.ean);
    purchaseItems.push({id,brandSlug:p.brand_slug,brand:name,name:storefrontName(p.name,p.ean,p.format),format:storefrontFormat(display.format),duration:display.duration,ean:p.ean,image,category:info?.category,description:p.ean&&unresolvedEditorial.has(p.ean)?null:info?.description,composition:lookupProductComposition(p.brand_slug,p.ean,info),cartProduct:selectable?cartProduct:null});
  }
  // An approved brand can have public product sheets without any verified purchasing offer.
  // Show those products in discovery using only the public projection, with no B2B fields.
  const offeredSlugs=new Set(purchaseItems.filter(p=>p.cartProduct).map(p=>p.brandSlug));
  const editorialSlugs=new Set(cleanPublic.map(p=>p.brand_slug));
  const directory=new Map([...data.discovery_brands,...brands].map(b=>[b.slug,{slug:b.slug,name:b.name}]));
  const discoveries=[...directory.values()].filter(b=>b.slug!=="vog-protect"&&editorialSlugs.has(b.slug)&&!offeredSlugs.has(b.slug));
  const discoveryNames=new Map(discoveries.map(b=>[b.slug,b.name]));
  const discoveryItems:BoutiqueItem[]=cleanPublic.filter(p=>discoveryNames.has(p.brand_slug)).map(p=>({
    id:p.id,brandSlug:p.brand_slug,brand:discoveryNames.get(p.brand_slug)!,name:storefrontName(p.name,p.ean,p.format),format:storefrontFormat(p.format),
    ean:p.ean,image:p.image_url,category:p.category,composition:lookupProductComposition(p.brand_slug,p.ean,p),cartProduct:null,
  }));
  const vogItemsUnfiltered:BoutiqueItem[]=(includeVog?vogProducts:[]).map(p=>{
    const id="vog:"+p.ref,grid=vogTiers[p.ref];
    // Use either the dated PDF grid for these SKUs or the supplier spreadsheet price, never a mixture.
    const cents=grid?.values[0]?.[1]??p.price;
    const canDraft=cents!==null&&cents>0&&p.pcb!==null&&Number.isSafeInteger(p.pcb)&&p.pcb>0;
    const serum=p.ref==="SERUMPHYSIOSTER500"||p.ref==="SERUMPHYSIOSTERI1L";
    const special=/brumisat|ventilat|commande exclusive|précommande|precommande/i.test([p.name,p.family,p.category].join(" "));
    const format=p.pcb?"Colis de "+p.pcb:null;
    const cartProduct:OfficineProduct|null=canDraft?{id,brand_slug:"vog-protect",name:p.name,ean:p.ean,format,image_url:p.photo,
      min_qty:p.pcb!,qty_step:p.pcb!,price_ht:cents/100,
      freightClass:serum?"vog-serum":special?"vog-special":undefined,
      tiers:grid?.values.map(([quantity,price])=>({min_qty:quantity,price_ht:price/100,free_qty:grid.bonus&&quantity===24?2:0}))??[]}:null;
    if(cartProduct)cartProducts.push(cartProduct);
    return {id,brandSlug:"vog-protect",brand:"Vog Protect",name:p.name,format,
      ean:p.ean,image:p.photo,category:p.family,technical:vogTechnicalDetails(p),composition:lookupProductComposition("vog-protect",p.ean),cartProduct,vogPrice:cents===null?null:cents/100};
  });
  // The supplier export lists a legacy alias for the same EAN without a pack.
  // Keep the confirmed orderable reference; never collapse two purchasing references.
  const vogItems=vogItemsUnfiltered.filter(p=>{
    if(p.id!=="vog:APPUIETETEMEMFORME"||p.ean!=="3561869111728"||p.cartProduct)return true;
    return !vogItemsUnfiltered.some(q=>q.id==="vog:APPUIETETEMEMFORM"&&q.ean===p.ean&&
      q.name===p.name&&q.vogPrice===p.vogPrice&&!!q.cartProduct);
  });
  const merchandisingBrands=brands.map(b=>b.slug==="vk-swiss"?{...b,implantation:vkImplantationOffer(purchaseItems.filter(p=>p.brandSlug==="vk-swiss"&&!!p.cartProduct).map(p=>({id:p.id,ean:p.ean})))}:b);
  const localFreight=freight.map(g=>data.mode!=="sales"&&g.brands.includes("vitalora")&&g.brands.includes("bloomster")
    ?{...g,brands:[...g.brands.filter(slug=>slug!=="noto"),"noto"],franco:{...g.franco,"3":40000}}:g);
  const cartBrands:OfficineBrand[]=[...merchandisingBrands];
  if(includeVog)cartBrands.push({slug:"vog-protect",name:"Vog Protect",vogFreight:true});
  return {products:cartProducts,brands:cartBrands,merchandisingBrands,freight:localFreight,purchaseItems,discoveryItems,vogItems,vogSnapshot};
}
