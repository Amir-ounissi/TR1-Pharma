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
type ImplantationField="pharmacy_name"|"contact_name"|"email"|"city"|"brand_slugs"|"implantation_product_id"|"note";
export type ImplantationRequestState={message?:string;fields?:Partial<Record<ImplantationField,string>>};
const formErrors:Record<ImplantationField,string>={
 pharmacy_name:"Indiquez le nom de votre pharmacie (2 à 180 caractères).",
 contact_name:"Indiquez votre prénom et votre nom (2 à 120 caractères).",
 email:"Indiquez une adresse e-mail professionnelle valide.",
 city:"Indiquez la ville de votre pharmacie (2 à 120 caractères).",
 brand_slugs:"Choisissez au moins une marque.",
 implantation_product_id:"Choisissez jusqu’à 20 références du catalogue.",
 note:"Vérifiez votre message ou raccourcissez-le.",
};
const retryMessage="L’envoi n’a pas pu être confirmé. Réessayez dans un instant, sans ressaisir vos informations.";
const validationError=(fields:ImplantationRequestState["fields"]):ImplantationRequestState=>({
 message:"Vérifiez les informations ci-dessous avant de renvoyer votre demande.",
 fields,
});

async function submitImplantationRequest(form:FormData):Promise<ImplantationRequestState>{
 const fromSelection=form.get("selection")==="1";
 const productIds=z.array(z.uuid()).max(20).safeParse(form.getAll("implantation_product_id"));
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
 if(!p.success||!productIds.success||(fromSelection&&!p.data?.note)){
   const fields:NonNullable<ImplantationRequestState["fields"]>={};
   if(!p.success)for(const issue of p.error.issues){
     const key=issue.path[0];
     if(typeof key==="string"&&Object.hasOwn(formErrors,key)){
       const field=key as ImplantationField;
       fields[field]=formErrors[field];
     }
   }
   if(!productIds.success)fields.implantation_product_id=formErrors.implantation_product_id;
   if(p.success&&fromSelection&&!p.data.note)fields.note="Votre sélection n’a pas pu être jointe. Indiquez les références souhaitées dans votre message.";
   return Object.keys(fields).length?validationError(fields):{message:retryMessage};
 }
 if(p.data.website)redirect("/vitrine?envoye=1#contact");

 let selectionItems:{product_id:string;quantity:number|null}[]=[];
 const selectionError=()=>validationError({note:"Impossible de lire la sélection jointe. Revenez au catalogue pour la préparer à nouveau."});
 const rawItems=form.get("selection_items");
 if(fromSelection&&typeof rawItems==="string"&&rawItems){
   if(rawItems.length>16000)return selectionError();
   let decoded:unknown;try{decoded=JSON.parse(rawItems);}catch{return selectionError();}
   const parsed=z.array(z.object({product_id:z.uuid(),quantity:z.number().int().min(1).max(5000)})).min(1).max(100).safeParse(decoded);
   if(!parsed.success||new Set(parsed.data.map(item=>item.product_id)).size!==parsed.data.length)return selectionError();
   selectionItems=parsed.data;
 }
 const withQuantity=new Set(selectionItems.map(item=>item.product_id));
 for(const product_id of new Set(productIds.data)){
   if(!withQuantity.has(product_id))selectionItems.push({product_id,quantity:null});
 }
 if(selectionItems.length>100)return validationError({implantation_product_id:formErrors.implantation_product_id});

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
 try{
   const db=await createServerSupabase();if(!db)return {message:retryMessage};
   const {error}=selectionItems.length>0
    ?await db.rpc("submit_public_brand_selection",{...params,p_share_code:shareCode,p_selection:selectionItems})
    :shareCode
    ?await db.rpc("submit_public_brand_interest_with_share",{...params,p_share_code:shareCode})
    :await db.rpc("submit_public_brand_interests",params);
   if(error?.message==="Trop de demandes")return {message:"Plusieurs demandes ont déjà été reçues. Patientez 15 minutes avant de réessayer."};
   if(error?.message==="Une ou plusieurs marques ne sont pas disponibles")return validationError({brand_slugs:"Une des marques choisies n’est plus disponible. Modifiez la sélection avant de réessayer."});
   if(error)return {message:retryMessage};
 }catch{return {message:retryMessage};}
 revalidatePath("/app/catalogue-public");
 revalidatePath("/app");
 redirect("/vitrine?envoye=1#contact");
}

// In the hydrated form the return value contains messages only; entered values remain in the page controls.
export async function submitBrandInterestInline(_previous:ImplantationRequestState,form:FormData):Promise<ImplantationRequestState>{
 return submitImplantationRequest(form);
}

// A conventional POST remains safe when the public form has not yet hydrated.
export async function submitBrandInterest(form:FormData){
 await submitImplantationRequest(form);
 redirect("/vitrine?erreur=contact#contact");
}
