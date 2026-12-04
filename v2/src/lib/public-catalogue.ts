export type PublicCatalogueProduct={
 id:string;brand_slug:string;name:string;sku:string|null;ean:string|null;format:string|null;category:string|null;
 image_url:string|null;description:string|null;benefits:string|null;actives:string|null;inci:string|null;
 usage_advice:string|null;precautions:string|null;requestable:boolean;recommended_retail_ttc:number|null;
};
const vkRecommendedRetail:Record<string,number>={
 "7629999810969":29.90,
 "7629999601949":32.90,
 "7629999608559":31.90,
 "7629999637191":34.90,
 "7629999731837":31.90,
 "7629999149366":34.90,
};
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
export function sanitizePublicProduct(value:unknown):PublicCatalogueProduct{
 const p=(value&&typeof value==="object"?value:{}) as Record<string,unknown>;
 const text=(key:string)=>sanitizePublicText(p[key]);
 const nullable=(key:string)=>typeof p[key]==="string"?p[key] as string:null;
 const ean=nullable("ean");
 const requestable=p.requestable!==false;
 const rawPrice=p.recommended_retail_ttc??p.retail_ttc??(ean?vkRecommendedRetail[ean]:null);
 const numericPrice=Number(rawPrice);
 const recommendedRetail=requestable&&Number.isFinite(numericPrice)&&numericPrice>0?numericPrice:null;
 return {
  id:String(p.id??""),brand_slug:String(p.brand_slug??""),name:String(p.name??""),
  sku:nullable("sku"),ean,format:nullable("format"),category:nullable("category"),
  image_url:nullable("image_url"),description:text("description"),benefits:text("benefits"),
  actives:text("actives"),inci:text("inci"),usage_advice:text("usage_advice"),precautions:text("precautions"),
  requestable,recommended_retail_ttc:recommendedRetail,
 };
}
