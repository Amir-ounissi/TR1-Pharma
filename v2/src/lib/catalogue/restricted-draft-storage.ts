import {cartLine,type CartQuantities,type OfficineBrand,type OfficineProduct} from "./officine-cart";
export const maxRestrictedReferences=100;
export type RestrictedDraft={version:1;expiresAt:string;selection:CartQuantities;reorderBrands:string[]};

export function readRestrictedDraft(raw:string|null,products:OfficineProduct[],brands:OfficineBrand[],expiresAt:string,now=Date.now()):RestrictedDraft|null {
  const permanent=expiresAt==="infinity";
  if(!raw||raw.length>32000||(!permanent&&!(Date.parse(expiresAt)>now)))return null;
  let saved:unknown;
  try {saved=JSON.parse(raw);} catch {return null;}
  if(!saved||typeof saved!=="object")return null;
  const draft=saved as Partial<RestrictedDraft>;
  // A still-valid basket can follow its own link when the time limit is removed.
  const extended=permanent&&typeof draft.expiresAt==="string"&&Date.parse(draft.expiresAt)>now;
  if(draft.version!==1||(!extended&&draft.expiresAt!==expiresAt)||!draft.selection||typeof draft.selection!=="object"||Array.isArray(draft.selection))return null;
  const byId=new Map(products.map(p=>[p.id,p]));
  const valid=Object.entries(draft.selection).slice(0,maxRestrictedReferences).filter(([id,n])=>{
    const p=byId.get(id);
    return p&&typeof n==="number"&&Number.isSafeInteger(n)&&n>0&&!cartLine(p,n).error;
  });
  const authorizedModes=new Set(brands.filter(b=>b.implantation).map(b=>b.slug));
  const reorderBrands=Array.isArray(draft.reorderBrands)?[...new Set(draft.reorderBrands.filter(x=>authorizedModes.has(x)))]:[];
  return {version:1,expiresAt,selection:Object.fromEntries(valid),reorderBrands};
}
