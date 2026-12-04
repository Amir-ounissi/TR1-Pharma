export type PublicCatalogueProduct={
 id:string;brand_slug:string;name:string;sku:string|null;ean:string|null;format:string|null;category:string|null;
 image_url:string|null;description:string|null;benefits:string|null;actives:string|null;inci:string|null;
 usage_advice:string|null;precautions:string|null;requestable:boolean;
};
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
 return {
  id:String(p.id??""),brand_slug:String(p.brand_slug??""),name:String(p.name??""),
  sku:nullable("sku"),ean:nullable("ean"),format:nullable("format"),category:nullable("category"),
  image_url:nullable("image_url"),description:text("description"),benefits:text("benefits"),
  actives:text("actives"),inci:text("inci"),usage_advice:text("usage_advice"),precautions:text("precautions"),
  requestable:p.requestable!==false,
 };
}
