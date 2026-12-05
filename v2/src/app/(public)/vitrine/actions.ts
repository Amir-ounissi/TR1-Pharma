"use server";
import {revalidatePath} from "next/cache";
import {redirect} from "next/navigation";
import {z} from "zod";
import {shareCodePattern} from "@/lib/public-catalogue-links";
import {createServerSupabase} from "@/lib/supabase/server";
const tokenSchema=z.string().regex(/^[a-f0-9]{64}$/);
export async function submitPublicCatalogueRequestAction(form:FormData){
 const token=tokenSchema.safeParse(form.get("token"));
 if(!token.success)redirect("/vitrine");
 const base="/vitrine/prive/"+token.data;
 const p=z.object({contact_name:z.string().trim().min(2).max(120),email:z.email().max(254),phone:z.string().trim().max(30),city:z.string().trim().max(120),note:z.string().trim().max(1500),items_json:z.string().min(2).max(20000),website:z.string().max(200)}).safeParse(Object.fromEntries(["contact_name","email","phone","city","note","items_json","website"].map(k=>[k,form.get(k)??""])));
 if(!p.success)redirect(base+"?erreur=coordonnees#transmission");
 if(p.data.website)redirect(base+"?erreur=coordonnees");
 let raw:unknown;try{raw=JSON.parse(p.data.items_json);}catch{redirect(base+"?erreur=panier");}
 const items=z.array(z.object({product_id:z.uuid(),quantity:z.number().int().min(1).max(5000)})).min(1).max(100).safeParse(raw);
 if(!items.success||new Set(items.data.map(x=>x.product_id)).size!==items.data.length)redirect(base+"?erreur=panier");
 const db=await createServerSupabase();if(!db)redirect(base+"?erreur=indisponible");
 const {data:{user},error:authError}=await db.auth.getUser();if(authError||!user?.email||user.email.toLowerCase()!==p.data.email.toLowerCase())redirect(base+"?erreur=connexion#transmission");
 const {error}=await db.rpc("submit_catalogue_link_request",{p_token:token.data,p_contact_name:p.data.contact_name,p_email:p.data.email,p_phone:p.data.phone||null,p_city:p.data.city||null,p_note:p.data.note||null,p_items:items.data,p_honeypot:""});
 if(error)redirect(base+"?erreur=conditions");
 revalidatePath("/app/catalogue-public");revalidatePath("/app");redirect(base+"/merci?envoye=1");
}
export async function submitBrandInterest(form:FormData){
 const submittedSlugs=form.getAll("brand_slugs").filter((value):value is string=>typeof value==="string").slice(0,20);
 const fromSelection=form.get("selection")==="1";
 const submittedProducts=form.getAll("implantation_product_id");
 const productIds=z.array(z.uuid()).max(20).safeParse(submittedProducts);
 const publicProductIds=[...new Set(submittedProducts.flatMap(value=>{
   const parsed=z.uuid().safeParse(value);
   return parsed.success?[parsed.data]:[];
 }))].slice(0,20);
 const selectionQuery=(publicProductIds.length?"&references="+encodeURIComponent(publicProductIds.join(",")):"")+(submittedSlugs.length?"&marques="+encodeURIComponent(submittedSlugs.join(",")):"")+(fromSelection?"&selection=1":"");
 const p=z.object({
  brand_slugs:z.array(z.string().min(1).max(100)).min(1).max(20).refine(values=>new Set(values).size===values.length),
  pharmacy_name:z.string().trim().min(2).max(180),
  contact_name:z.string().trim().min(2).max(120),
  email:z.email().max(254),
  city:z.string().trim().min(2).max(120),
  note:z.string().trim().max(40000),
  website:z.string().max(200),
 }).safeParse({
  brand_slugs:form.getAll("brand_slugs"),
  pharmacy_name:form.get("pharmacy_name")??"",
  contact_name:form.get("contact_name")??"",
  email:form.get("email")??"",
  city:form.get("city")??"",
  note:form.get("note")??"",
  website:form.get("website")??"",
 });
 if(!p.success||(fromSelection&&!p.data.note))redirect("/vitrine?erreur=contact"+selectionQuery+"#contact");
 if(p.data.website)redirect("/vitrine?envoye=1#contact");
 const db=await createServerSupabase();if(!db)redirect("/vitrine?erreur=contact"+selectionQuery+"#contact");
 const rawShareCode=form.get("public_share_code");
 const shareCode=typeof rawShareCode==="string"&&shareCodePattern.test(rawShareCode)?rawShareCode:null;
 const params={
  p_brand_slugs:p.data.brand_slugs,
  p_pharmacy_name:p.data.pharmacy_name,
  p_contact_name:p.data.contact_name,
  p_email:p.data.email,
  p_city:p.data.city,
  p_note:p.data.note||null,
  p_honeypot:"",
 };
 let selectionItems:{product_id:string;quantity:number|null}[]=[];
 if(!productIds.success)redirect("/vitrine?erreur=contact"+selectionQuery+"#contact");
 const rawItems=form.get("selection_items");
 if(fromSelection&&typeof rawItems==="string"&&rawItems){
   if(rawItems.length>16000)redirect("/vitrine?erreur=contact"+selectionQuery+"#contact");
   let decoded:unknown;try{decoded=JSON.parse(rawItems);}catch{redirect("/vitrine?erreur=contact"+selectionQuery+"#contact");}
   const parsed=z.array(z.object({product_id:z.uuid(),quantity:z.number().int().min(1).max(5000)})).min(1).max(100).safeParse(decoded);
   if(!parsed.success||new Set(parsed.data.map(item=>item.product_id)).size!==parsed.data.length)redirect("/vitrine?erreur=contact"+selectionQuery+"#contact");
   selectionItems=parsed.data;
 }
 const withQuantity=new Set(selectionItems.map(item=>item.product_id));
 for(const product_id of new Set(productIds.data)){
   if(!withQuantity.has(product_id))selectionItems.push({product_id,quantity:null});
 }
 if(selectionItems.length>100)redirect("/vitrine?erreur=contact"+selectionQuery+"#contact");
 const {error}=selectionItems.length>0
  ?await db.rpc("submit_public_brand_selection",{...params,p_share_code:shareCode,p_selection:selectionItems})
  :shareCode
  ?await db.rpc("submit_public_brand_interest_with_share",{...params,p_share_code:shareCode})
  :await db.rpc("submit_public_brand_interests",params);
 if(error)redirect("/vitrine?erreur=contact"+selectionQuery+"#contact");
 revalidatePath("/app/catalogue-public");
 revalidatePath("/app");
 redirect("/vitrine?envoye=1#contact");
}
