import "server-only";
import {createHash} from "node:crypto";
import {requirePharmacy,requireOwner} from "@/lib/auth";
import {ownerPreviewRate} from "./owner-preview-rates";
import {sanitizePublicProduct} from "@/lib/public-catalogue";
import {storefrontFeatured,storefrontName,storefrontFormat} from "@/app/(public)/vitrine/storefront-products";
import {vogProducts,vogTiers} from "@/app/(public)/vitrine/vog-protect/catalogue-data";
import {catalogueFreightGroups} from "./officine-freight.server";
import {privateTerms,maskSchedule} from "./private-terms.server";
import {maskCodes,quantityRule} from "./implantation";
import {bloomsterTiers,vkImplantationOffer,includedInPrivateNoto} from "./restricted-trade-rules";
import type {Item,Range,Inventory} from "./account-cart";
import {cartCents,type OfficineProduct} from "./officine-cart";
import type {PharmacyBrand} from "@/lib/pharmacy-brands";

type Offer=Pick<OfficineProduct,"id"|"price_ht"|"min_qty"|"qty_step"|"tiers"|"vat_rate">&{brand_id:string};
type Directory={brands:{slug:string;name:string;id:string}[];products:unknown[]};
export async function accountInventory(){
 const {db,user}=await requirePharmacy();
 const memberships=await db.from("pharmacy_memberships").select("pharmacy_id").eq("user_id",user.id).eq("active",true).order("created_at").limit(1);
 if(memberships.error)throw new Error("Accès à vérifier.");
 const pharmacyId=memberships.data?.[0]?.pharmacy_id;
 if(!pharmacyId)return null;
 const [ph,directory,publicData,quote]=await Promise.all([
  db.from("pharmacies").select("name").eq("id",pharmacyId).single(),
  db.rpc("pharmacy_brand_directory"),db.rpc("public_catalogue_data"),db.rpc("officine_quote_rates",{p_pharmacy:pharmacyId})]);
 if(quote.error||ph.error||directory.error||publicData.error||!ph.data)throw new Error("Catalogue indisponible.");
 const dir=(directory.data??[]) as PharmacyBrand[];
 const catalogue=publicData.data as Directory;
 const brands:Range[]=catalogue.brands.map(b=>({slug:b.slug,name:b.name,installed:dir.some(x=>x.brand_id===b.id&&x.status==="implanted")}));
 const authorized=dir.filter(b=>b.real_access&&b.reorder_ready).map(b=>b.brand_id);
 const rates=new Map<string,Offer>();
 for(const row of (quote.data??[]) as (Offer&{terms:Range["terms"]})[]){
  const slug=catalogue.brands.find(b=>b.id===row.brand_id)?.slug;
  const brand=brands.find(b=>b.slug===slug);
  if(!brand)continue;
  if(row.terms)brand.terms=row.terms;
  rates.set(row.id,row);
 }
 if(authorized.length){
  const [prod,rules,tiers]=await Promise.all([
   db.from("products").select("id,brand_id,price_ht,min_qty,qty_step,vat_rate").eq("published",true).in("brand_id",authorized),
   db.from("price_rules").select("product_id,min_qty,price_ht").eq("pharmacy_id",pharmacyId),
   db.from("product_quantity_tiers").select("product_id,min_qty,price_ht").eq("verified",true)]);
  if(prod.error||rules.error||tiers.error)throw new Error("Conditions indisponibles.");
  for(const p of prod.data){
   const individual=rules.data.filter(t=>t.product_id===p.id).sort((a,b)=>b.min_qty-a.min_qty);
   const common=tiers.data.filter(t=>t.product_id===p.id).sort((a,b)=>b.min_qty-a.min_qty);
   const amount=(n:number)=>individual.find(t=>t.min_qty<=n)?.price_ht??common.find(t=>t.min_qty<=n)?.price_ht??p.price_ht;
   const levels=[...new Set<number>([...individual,...common].map(t=>t.min_qty))].filter(n=>n>p.min_qty);
   rates.set(p.id,{...p,price_ht:amount(p.min_qty),tiers:levels.map(n=>({min_qty:n,price_ht:amount(n)}))});
  }
 }
 const data=buildInventory(catalogue,brands,rates);
 return {db,user,pharmacyId,pharmacy:ph.data.name as string,data,key:createHash("sha256").update(user.id+":"+pharmacyId).digest("hex")};
}

// The only caller of this preview is the authenticated owner. Read standard
// officine prices, not supplier costs, individual contracts or pharmacy sessions.
export async function ownerPreviewInventory(){
 const {db,user}=await requireOwner();
 const [publicData,discovery,tiers,offers,terms,blocked,stopped]=await Promise.all([
  db.rpc("public_catalogue_data"),
  db.from("brand_discovery_directory").select("brand_id").eq("discoverable",true),
  db.from("product_quantity_tiers").select("product_id,min_qty,price_ht").eq("verified",true),
  db.from("althesia_trade_offers").select("product_id,paid_quantity,purchase_unit_ht").eq("price_confirmed",true).eq("free_quantity",0),
  db.from("brand_trade_terms").select("brand_id,minimum_order_units,minimum_order_ht,shipping_fee_ht,free_shipping_from_ht").eq("verified",true),
  db.from("althesia_product_specs").select("product_id").eq("market_status","food_cbd_blocked"),
  db.from("product_discontinuations").select("brand_id,ean")]);
 if([publicData,discovery,tiers,offers,terms,blocked,stopped].some(r=>r.error)||!publicData.data)throw new Error("Aperçu officine indisponible.");
 const catalogue=publicData.data as Directory;
 const discoverable=new Set((discovery.data??[]).map(r=>r.brand_id));
 const blockedIds=new Set((blocked.data??[]).map(r=>r.product_id));
 const discontinued=new Set((stopped.data??[]).map(r=>r.brand_id+":"+r.ean));
 const publicProducts=new Set(catalogue.products.map(sanitizePublicProduct).filter(p=>p.requestable).map(p=>p.id));
 const brands:Range[]=catalogue.brands.map(b=>({slug:b.slug,name:b.name,installed:false}));
 const rates=new Map<string,Offer>();
 const batchSize=500;
 for(let offset=0;;offset+=batchSize){
  const prod=await db.from("products").select("id,brand_id,ean,price_ht,min_qty,qty_step,vat_rate").eq("public_listing_visible",true).gt("price_ht",0).order("id").range(offset,offset+batchSize-1);
  if(prod.error)throw new Error("Tarifs officinaux indisponibles.");
  for(const p of prod.data){
   if(!publicProducts.has(p.id)||!discoverable.has(p.brand_id)||blockedIds.has(p.id)||discontinued.has(p.brand_id+":"+p.ean))continue;
   rates.set(p.id,ownerPreviewRate(p,tiers.data??[],offers.data??[]));
  }
  if(prod.data.length<batchSize)break;
 }
 for(const b of brands){
  const brandId=catalogue.brands.find(c=>c.slug===b.slug)?.id;
  const term=(terms.data??[]).find(t=>t.brand_id===brandId);
  if(term&&[...rates.values()].some(r=>r.brand_id===brandId)){
   b.terms={minimum_order_units:term.minimum_order_units,minimum_order_ht:term.minimum_order_ht,shipping_fee_ht:term.shipping_fee_ht,free_shipping_from_ht:term.free_shipping_from_ht};
  }
 }
 return {data:buildInventory(catalogue,brands,rates),key:createHash("sha256").update("owner-preview:"+user.id).digest("hex")};
}

// Shared projection: both the actual pharmacy and owner preview use the same presentation.
function buildInventory(catalogue:Directory,brands:Range[],rates:Map<string,Offer>):Inventory{
 // Actual pharmacy rates come from its authorized quote RPC. Preview rates
 // come from the owner-only standard-price query above.
 const granted=new Set([...rates.values()].filter(r=>Number(r.price_ht)>0).map(r=>r.brand_id));
 for(const b of brands){
  if(!catalogue.brands.some(x=>x.slug===b.slug&&granted.has(x.id)))continue;
  b.conditions=privateTerms(b.slug);
  b.canOrder=b.slug!=="mayilor"&&b.slug!=="mel-uniq";
 }
 const items:Item[]=storefrontFeatured(catalogue.products.map(sanitizePublicProduct)).map(p=>{
  const b=catalogue.brands.find(x=>x.slug===p.brand_slug)!;
  const raw=rates.get(p.id);
  const canQuote=p.requestable!==false&&(p.brand_slug!=="noto"||includedInPrivateNoto(p.ean,true));
  const rule=quantityRule(b.slug,p.ean);
  const canOrder=canQuote&&!!rule&&brands.some(x=>x.slug===b.slug&&x.canOrder);
  const poolMask=canOrder&&b.slug==="biodance"&&!!p.ean&&maskCodes.includes(p.ean);
  const retail=p.recommended_retail_ttc??p.observed_retail?.value;
  const name=storefrontName(p.name,p.ean,p.format);
  const price:OfficineProduct|null=canQuote&&raw&&raw.brand_id===b.id&&Number(raw.price_ht)>0?
    {id:p.id,brand_slug:b.slug,name,ean:p.ean,format:p.format,min_qty:raw.min_qty,qty_step:raw.qty_step,retail_ttc:retail,vat_rate:raw.vat_rate,price_ht:raw.price_ht,tiers:raw.tiers}:null;
  if(price)price.tiers=bloomsterTiers(p.ean,price);
  if(poolMask&&price&&!price.tiers.length&&price.min_qty===1&&price.qty_step===1)
   price.tiers=maskSchedule(cartCents(price.price_ht));
  return {id:p.id,slug:p.brand_slug,brand:b.name,name,sku:p.sku,ean:p.ean,format:storefrontFormat(p.format),
   photo:p.image_url,category:p.category,description:p.description,details:[p.benefits,p.actives,p.usage_advice,p.precautions].filter(Boolean).join("\n"),
   retail,date:p.observed_retail?.observedOn,price,canQuote,canOrder,poolMask,
   min:price?.min_qty??rule?.min??1,step:price?.qty_step??rule?.step??1};
 });
 const vk=brands.find(b=>b.slug==="vk-swiss");
 if(vk&&!vk.installed){
  const promo=vkImplantationOffer(items.filter(i=>i.slug==="vk-swiss"&&i.price));
  if(promo.productIds.length===6)vk.implantation=promo;
  else if(vk.canOrder){
   // A partial VK price list cannot safely evaluate the implantation offer.
   for(const item of items)if(item.slug==="vk-swiss")item.canOrder=false;
   vk.canOrder=false;
  }
 }
 brands.push({slug:"vog-protect",name:"Vog Protect",installed:false,vogFreight:true,canOrder:true,conditions:privateTerms("vog-protect")});
 for(const v of vogProducts){
  const id="vog:"+v.ref,grid=vogTiers[v.ref],cents=grid?.values[0][1]??v.price;
  const step=v.pcb&&v.pcb>0?v.pcb:1;
  const serum=["SERUMPHYSIOSTER500","SERUMPHYSIOSTERI1L"].includes(v.ref);
  const special=/brumisat|ventilat|commande exclusive|précommande|precommande/i.test([v.name,v.family,v.category].join(" "));
  const price:OfficineProduct|null=cents&&cents>0&&v.pcb&&v.pcb>0?{id,brand_slug:"vog-protect",name:v.name,ean:v.ean,
    price_ht:cents/100,min_qty:grid?.values[0][0]??step,qty_step:step,freightClass:serum?"vog-serum":special?"vog-special":undefined,
    tiers:grid?.values.map(([n,amount])=>({min_qty:n,price_ht:amount/100,free_qty:grid.bonus&&n===24?2:0}))??[]}:null;
  items.push({id,slug:"vog-protect",brand:"Vog Protect",name:v.name,sku:v.ref,vogSlug:v.slug,ean:v.ean,photo:v.photo,
   format:v.pcb?"Colis de "+v.pcb:"Conditionnement à confirmer",category:v.family,description:v.category==="Accueil"?null:v.category,
   canQuote:true,canOrder:true,price,listHt:cents,min:price?.min_qty??step,step});
 }
 return {brands,items,freight:catalogueFreightGroups()};
}
