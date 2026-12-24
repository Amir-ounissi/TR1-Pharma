"use server";
import {createHash,randomBytes} from "node:crypto";
import {z} from "zod";
import {requireOwner} from "@/lib/auth";
import {revalidatePath} from "next/cache";
export type LinkState={error?:string;path?:string;pharmacy?:string;recipient?:string;presentationOnly?:boolean;expiresAt?:string};
export async function generateCatalogueLink(_state:LinkState,form:FormData):Promise<LinkState>{
 const {db}=await requireOwner();const p=z.object({pharmacy_id:z.union([z.uuid(),z.literal("")]),name:z.string().trim().max(180),city:z.string().trim().max(120),email:z.email().max(254),lead_id:z.union([z.uuid(),z.literal("")])}).safeParse(Object.fromEntries(["pharmacy_id","name","city","email","lead_id"].map(k=>[k,form.get(k)??""])));
 if(!p.success)return {error:"Vérifiez les champs."};
 let lead:null|{id:string;email:string;matched_pharmacy_id:string|null;selection_items:unknown;pharmacy_name:string;city:string|null}=null;
 if(p.data.lead_id){
  const {data,error}=await db.from("public_catalogue_leads").select("id,email,matched_pharmacy_id,selection_items,pharmacy_name,city").eq("id",p.data.lead_id).not("interest_brand_id","is",null).maybeSingle();
  if(error||!data)return {error:"Demande d’origine introuvable."};
  lead=data;
 }
 const recipient=p.data.email.toLowerCase().trim();
 const mode = form.get("presentation_without_korean_terms");
 if(mode!==null&&mode!=="no"&&mode!=="yes")return {error:"Choisissez un type de lien."};
 const presentationOnly = mode==="yes";
 const bind=!presentationOnly&&!!lead&&Array.isArray(lead.selection_items)&&lead.selection_items.length>0;
 if(bind&&lead&&recipient!==lead.email.trim().toLowerCase())return {error:"L’e-mail doit correspondre à la demande pour récupérer sa sélection."};
 const sameOffice=(name:string,city:string|null)=>!!lead&&name.trim().toLowerCase()===lead.pharmacy_name.trim().toLowerCase()&&(city??"").trim().toLowerCase()===(lead.city??"").trim().toLowerCase();
 if(bind&&lead&&!p.data.pharmacy_id&&(lead.matched_pharmacy_id||!sameOffice(p.data.name,p.data.city)))return {error:"Choisissez l’officine de la demande d’origine pour y rattacher sa sélection."};
 let pharmacyId=p.data.pharmacy_id,pharmacyName="";
 if(!pharmacyId){if(p.data.name.length<2||p.data.city.length<2)return {error:"Renseignez le nom et la ville de la nouvelle officine."};
 const {data:existing,error:lookupError}=await db.from("pharmacies").select("id,name").eq("name",p.data.name).eq("city",p.data.city).limit(1);
 if(lookupError)return {error:"Impossible de vérifier la pharmacie."};
 if(existing?.length){pharmacyId=existing[0].id;pharmacyName=existing[0].name;}else{const {data,error}=await db.from("pharmacies").insert({name:p.data.name,city:p.data.city}).select("id,name").single();if(error||!data)return {error:"Création de l’officine impossible."};pharmacyId=data.id;pharmacyName=data.name;}
 }else{const {data,error}=await db.from("pharmacies").select("name,city").eq("id",pharmacyId).single();if(error||!data)return {error:"Officine introuvable."};if(bind&&lead&&(lead.matched_pharmacy_id?lead.matched_pharmacy_id!==pharmacyId:!sameOffice(data.name,data.city)))return {error:"Cette officine ne correspond pas à la demande d’origine."};pharmacyName=data.name;}
 const token=randomBytes(32).toString("hex"),tokenHash=createHash("sha256").update(token).digest("hex");
 const expiresAt=new Date(Date.now()+30*86400000).toISOString();
 const {error}=await db.from("pharmacy_catalogue_links").insert({
  pharmacy_id:pharmacyId,token_hash:tokenHash,invite_email:recipient,
  selection_lead_id:bind?lead?.id??null:null,show_supplier_estimates:false,
  presentation_without_korean_terms:presentationOnly,expires_at:expiresAt,
 });
 if(error)return {error:"Lien non créé. Réessayez."};
 revalidatePath("/app/catalogue-public");revalidatePath("/app/catalogue-public/liens");revalidatePath("/app/pharmacies");
 return {path:"/vitrine/prive/"+token,pharmacy:pharmacyName,recipient,presentationOnly,expiresAt};
}
export async function revokeCatalogueLink(form:FormData){
 const {db}=await requireOwner();const id=z.uuid().parse(form.get("id"));const {data,error}=await db.from("pharmacy_catalogue_links").update({revoked_at:new Date().toISOString()}).eq("id",id).is("revoked_at",null).select("id").maybeSingle();if(error||!data)throw new Error("Impossible de révoquer le lien.");revalidatePath("/app/catalogue-public/liens");
}
