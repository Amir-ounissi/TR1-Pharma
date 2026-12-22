import {createHash} from "node:crypto";
import {notFound} from "next/navigation";
import {createServerSupabase} from "@/lib/supabase/server";
import {sanitizePublicProduct} from "@/lib/public-catalogue";
import {catalogueFreightGroups} from "@/lib/catalogue/officine-freight.server";
import {restrictedCommercialInventory, type SalesPresentationData} from "@/lib/catalogue/restricted-commercial-inventory";
import {OfficineBoutique} from "@/components/catalogue/officine-boutique";
import {RestrictedDraftProvider} from "@/components/catalogue/restricted-draft-cart";

export const dynamic="force-dynamic";
export const metadata={
  title:"Catalogue commercial privé | TR1 PHARMA",
  robots:{index:false,follow:false,nocache:true},referrer:"no-referrer" as const,
};

type Rate=Pick<SalesPresentationData["products"][number],
  "brand_slug"|"price_ht"|"min_qty"|"qty_step"|"tiers"|"vat_rate">&{id:string};
type Grant={name:string;expires_at:string;slugs:string[];rates:Rate[]};
type Brand={slug:string;name:string;id:string};

export default async function SalesPage({params}:{params:Promise<{token:string}>}){
  const {token}=await params;
  if(!/^[a-f0-9]{64}$/.test(token))notFound();
  const db=await createServerSupabase();
  if(!db)throw new Error("Catalogue indisponible.");
  const access=await db.rpc("sales_catalogue_data",{p_token:token});
  if(access.error)throw new Error("Accès indisponible.");
  const grant=access.data as Grant|null;
  if(!grant)notFound();
  const permanent=grant.expires_at==="infinity";
  if(!permanent&&!(Date.parse(grant.expires_at)>Date.now()))notFound();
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
  const freight=catalogueFreightGroups().filter(group=>group.brands.every(slug=>allowed.has(slug)));
  const inventory=restrictedCommercialInventory(presentation,freight,publicRows);
  const key="tr1-sales:"+createHash("sha256").update("draft:"+token).digest("hex");
  const expires=permanent?null:new Intl.DateTimeFormat("fr-FR",{dateStyle:"long",timeZone:"Europe/Paris"}).format(new Date(grant.expires_at));
  return <RestrictedDraftProvider products={inventory.products} brands={inventory.brands}
    freight={inventory.freight} storageKey={key} expiresAt={grant.expires_at}>
    <OfficineBoutique sales pharmacy={presentation.pharmacy} expiresLabel={expires}
      brands={inventory.merchandisingBrands} purchaseItems={inventory.purchaseItems}
      discoveryItems={inventory.discoveryItems} vogItems={inventory.vogItems} vogSnapshot={inventory.vogSnapshot}/>
  </RestrictedDraftProvider>;
}
