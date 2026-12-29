import galleries from "./catalogue/legacy-product-images.json";
import packshots from "./catalogue/product-packshots.json";
import mediaByEan from "./brand-product-media.json";
import observedPrices from "./public-observed-retail.json";

export type ObservedRetailPrice={value:number;observedOn:string;sellers:number};
type InternetPriceEntry={brand:string;format:string;name?:string;observed_on?:string;quotes:{cents:number}[]};
const publicObservations:Record<string,InternetPriceEntry>=observedPrices.products;
function findObservedPrice(ean:string|null,brand:unknown,format:string|null,id:string,name:string):ObservedRetailPrice|null{
 const byEan=ean?publicObservations[ean]:undefined;
 const entry=byEan??publicObservations[id];
 if(!entry||entry.brand!==brand||entry.format!==format||!entry.quotes.length||(!byEan&&entry.name!==name))return null;
 const sum=entry.quotes.reduce((total,row)=>total+row.cents,0);
 return {value:Math.round(sum/entry.quotes.length)/100,observedOn:entry.observed_on??observedPrices.observed_on,sellers:entry.quotes.length};
}

type OfficialProductMedia={source:string;photos:string[]};
const officialMedia: Record<string, OfficialProductMedia> = mediaByEan;
export function getOfficialProductMedia(ean:string|null|undefined,id?:string) {
 return (ean ? officialMedia[ean] : undefined) ?? (id ? officialMedia[id] : undefined);
}
// Supplier's recommended consumer prices, intentionally separate from B2B data.
// Mel’Uniq: 2026 grid and pharmacy deck. Mayilôr: September–December 2026 B2B grid, PVC column only.
const supplierRetail: Record<string, {brand:string;value:number;through?:string}> = {
 // PAALM 2026 grid: PVC TTC column; accessories without GTIN matched by their catalogue SKU.
 "PAALM-REF-BANDEAU-DOS":{brand:"paalm",value:16.90},
 "3770032468259":{brand:"paalm",value:16.90},
 "3770032468280":{brand:"paalm",value:16.90},
 "3770032468273":{brand:"paalm",value:16.90},
 "3770032468266":{brand:"paalm",value:16.90},
 "3770032468402":{brand:"paalm",value:16.90},
 "3770032468471":{brand:"paalm",value:16.90},
 "3770032468297":{brand:"paalm",value:16.90},
 "3770032468303":{brand:"paalm",value:24.90},
 "3770032468310":{brand:"paalm",value:24.90},
 "3770032468181":{brand:"paalm",value:24.90},
 "3770032468167":{brand:"paalm",value:24.90},
 "3770032468457":{brand:"paalm",value:24.90},
 "3770032468464":{brand:"paalm",value:24.90},
 "3770032468327":{brand:"paalm",value:24.90},
 "3770032468334":{brand:"paalm",value:19.90},
 "3770032468341":{brand:"paalm",value:19.90},
 "3770032468358":{brand:"paalm",value:34.90},
 "3770032468365":{brand:"paalm",value:34.90},
 "3770032468440":{brand:"paalm",value:49.90},
 "3770032468433":{brand:"paalm",value:49.90},
 "3770032468426":{brand:"paalm",value:49.90},
 "3770032468198":{brand:"paalm",value:29.90},
 "3770032468211":{brand:"paalm",value:29.90},
 "3770032468204":{brand:"paalm",value:29.90},
 "3770032468228":{brand:"paalm",value:29.90},
 "3770032468501":{brand:"paalm",value:16.90},
 "3770032468518":{brand:"paalm",value:16.90},
 "3770032468525":{brand:"paalm",value:19.90},
 "3770032468488":{brand:"paalm",value:16.90},
 "3770032468495":{brand:"paalm",value:16.90},
 "3770032468020":{brand:"paalm",value:29.90},
 "3770032468099":{brand:"paalm",value:32.90},
 "3770032468082":{brand:"paalm",value:32.90},
 "3770032468013":{brand:"paalm",value:32.90},
 "3770032468006":{brand:"paalm",value:32.90},
 "3770032468037":{brand:"paalm",value:12.90},
 "3770032468051":{brand:"paalm",value:12.90},
 "3770032468044":{brand:"paalm",value:19.90},
 "3770032468068":{brand:"paalm",value:29.90},
 "3770032468372":{brand:"paalm",value:32.90},
 "3770032468396":{brand:"paalm",value:32.90},
 "3770032468389":{brand:"paalm",value:32.90},
 "PAALM-REF-TROUSSE":{brand:"paalm",value:19.90},
 "3770038951304":{brand:"mel-uniq",value:24},
 "3770038951410":{brand:"mel-uniq",value:39.90},
 "3770038951441":{brand:"mel-uniq",value:36},
 "3770038951427":{brand:"mel-uniq",value:26.90},
 "3770038810014":{brand:"mayilor",value:23.60,through:"2026-12-31"},
 "3770038810007":{brand:"mayilor",value:25.40,through:"2026-12-31"},
 "3770038810021":{brand:"mayilor",value:24.80,through:"2026-12-31"},
 "3770038810069":{brand:"mayilor",value:64.90,through:"2026-12-31"},
};
function getSupplierRetail(ean:string|null,brand:unknown,sku:string|null) {
 const entry = ean ? supplierRetail[ean] : brand==="paalm"&&sku ? supplierRetail[sku] : undefined;
 if(!entry||entry.brand!==brand||entry.through&&new Date().toISOString().slice(0,10)>entry.through) return null;
 return entry.value;
}

export type PublicCatalogueProduct={
 id:string;brand_slug:string;name:string;sku:string|null;ean:string|null;format:string|null;category:string|null;
 image_url:string|null;description:string|null;benefits:string|null;actives:string|null;inci:string|null;
 usage_advice:string|null;precautions:string|null;editorial_source_url:string|null;requestable:boolean;recommended_retail_ttc:number|null;observed_retail:ObservedRetailPrice|null;
};
const vkRecommendedRetail:Record<string,number>={
 "7629999810969":29.90,
 "7629999601949":32.90,
 "7629999608559":31.90,
 "7629999637191":34.90,
 "7629999731837":31.90,
 "7629999149366":34.90,
};
export function recommendedVkRetail(ean:string|null|undefined){
 return ean?vkRecommendedRetail[ean]??null:null;
}
export function formatRecommendedRetailPrice(value:number|null|undefined):string|null{
 if(value==null||!Number.isFinite(value)||value<=0)return null;
 return new Intl.NumberFormat("fr-FR",{style:"currency",currency:"EUR",minimumFractionDigits:2,maximumFractionDigits:2}).format(value);
}
export function sanitizePublicText(value:unknown):string|null{
 if(typeof value!=="string"||!value.trim())return null;
 const cleaned=value
  .replace(/\bprix de vente conseillé(?:\s+catalogue)?\s*:\s*\d[\d\s.,]*\s*(?:€|EUR)\s*TTC\.?/gi," ")
  .replace(/[ \t]{2,}/g," ")
  .replace(/[ \t]+\n/g,"\n")
  .replace(/\n[ \t]+/g,"\n")
  .replace(/\n{3,}/g,"\n\n")
  .trim();
 return cleaned||null;
}
// Only use a local photo for the approved product, brand, EAN and presentation.
// A null EAN is never a lookup key. The UUID and format distinguish the mask boxes.
type Packshot={brand:string;ean:string|null;format:string|null;file:string};
const legacyPhotos:Record<string,string[]>=galleries;
const verifiedPhotos:Record<string,Packshot>=packshots;
function verifiedPhoto(id:string,brand:unknown,ean:string|null,format:string|null){
 const match=verifiedPhotos[id];
 return match && match.brand===brand && match.ean===ean && match.format===format
   ? "/images/catalogue/2026-12/"+match.file : null;
}

// Single sachets and corrected COSRX thumbnails. Never use a multipack for a unit.
const unitPhotos=new Set(["8809937361718","8809937361725","8809891184583","8809891184569","8809891184606"]);
const cosrxPhotos=new Set(["8809598450561","8809416470054"]);
export function sanitizePublicProduct(value:unknown):PublicCatalogueProduct{
 const p=(value&&typeof value==="object"?value:{}) as Record<string,unknown>;
 const text=(key:string)=>sanitizePublicText(p[key]);
 const nullable=(key:string)=>typeof p[key]==="string"?p[key] as string:null;
 const ean=nullable("ean");
 const requestable=p.requestable!==false;
 const rawFormat=nullable("format");
 // The 60-pad pot for this EAN is marked 160 g on the pack.
 const format=ean==="8809891187782"&&rawFormat==="60 pads / 140 g"?"60 pads / 160 g":rawFormat;
 const photo=ean&&((unitPhotos.has(ean)&&format?.startsWith("1 masque"))||cosrxPhotos.has(ean))
   ? "/brand-assets/catalogue/"+ean+".webp"
   : verifiedPhoto(String(p.id??""),p.brand_slug,ean,format)??nullable("image_url");
 const rawPrice=p.recommended_retail_ttc??p.retail_ttc??getSupplierRetail(ean,p.brand_slug,nullable("sku"))??(ean?vkRecommendedRetail[ean]:null);
 const numericPrice=Number(rawPrice);
 const recommendedRetail=requestable&&Number.isFinite(numericPrice)&&numericPrice>0?numericPrice:null;
 return {
  id:String(p.id??""),brand_slug:String(p.brand_slug??""),name:String(p.name??""),
  sku:nullable("sku"),ean,format,category:nullable("category"),
  image_url:photo??getOfficialProductMedia(ean,String(p.id??""))?.photos[0]??legacyPhotos[String(p.id??"")]?.[0]??null,
  editorial_source_url:getOfficialProductMedia(ean,String(p.id??""))?.source??null,description:text("description"),benefits:text("benefits"),
  actives:text("actives"),inci:text("inci"),usage_advice:text("usage_advice"),precautions:text("precautions"),
  requestable,recommended_retail_ttc:recommendedRetail,
  observed_retail:requestable&&recommendedRetail===null?findObservedPrice(ean,p.brand_slug,format,String(p.id??""),String(p.name??"")):null,
 };
}
