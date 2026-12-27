import "server-only";
import {createServerSupabase} from "@/lib/supabase/server";
import {sanitizePublicProduct} from "@/lib/public-catalogue";
import {catalogueFreightGroups} from "./officine-freight.server";
import {restrictedCommercialInventory, type SalesPresentationData} from "./restricted-commercial-inventory";
import type {SalesPharmacy} from "./sales-order";

type Rate=Pick<SalesPresentationData["products"][number],
  "brand_slug"|"price_ht"|"min_qty"|"qty_step"|"tiers"|"vat_rate">&{id:string};
type Grant={name:string;expires_at:string;slugs:string[];rates:Rate[];pharmacies:SalesPharmacy[]};
type Brand={slug:string;name:string;id:string};

// Both reads and submissions use the same permission-checked projection.
export async function salesInventory(token:string){
  if(!/^[a-f0-9]{64}$/.test(token))return null;
  const db=await createServerSupabase();
  if(!db)throw new Error("Catalogue indisponible.");
  const access=await db.rpc("sales_catalogue_data",{p_token:token});
  if(access.error)throw new Error("Accès indisponible.");
  const grant=access.data as Grant|null;
  if(!grant)return null;
  const permanent=grant.expires_at==="infinity";
  if(!permanent&&!(Date.parse(grant.expires_at)>Date.now()))return null;
  const {data,error}=await db.rpc("public_catalogue_data");
  if(error||!data)throw new Error("Catalogue indisponible.");

  // Join only permitted, visible products. Never send the full directory to the client.
  const allowed=new Set(grant.slugs);
  const brands=(data.brands as Brand[]).filter(b=>allowed.has(b.slug))
    .map(({id,slug,name})=>({id,slug,name,terms:null,offers:[]}));
  const rates=new Map(grant.rates.map(r=>[r.id,r]));
  const publicRows=(data.products as {brand_slug:string}[]).filter(p=>allowed.has(p.brand_slug));
  const products=publicRows.map(sanitizePublicProduct).flatMap(p=>{
    const rate=rates.get(p.id);
    if(!p.requestable||!rate||rate.brand_slug!==p.brand_slug)return [];
    return [{...rate,name:p.name,ean:p.ean,format:p.format,image_url:p.image_url,
      retail_ttc:p.recommended_retail_ttc}];
  });
  const presentation:SalesPresentationData={
    mode:"sales",pharmacy:{name:grant.name,city:null},expires_at:grant.expires_at,
    brands,products,discovery_brands:[],includeVog:allowed.has("vog-protect"),
  };
  const freight=catalogueFreightGroups().map(group=>({...group,brands:group.brands.filter(slug=>allowed.has(slug))}))
    .filter(group=>group.brands.length>0);
  const inventory=restrictedCommercialInventory(presentation,freight,publicRows);
  return {db,inventory,grant,permanent,pharmacy:presentation.pharmacy};
}
