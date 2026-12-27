"use server";

import {createHash,randomBytes} from "node:crypto";
import {revalidatePath} from "next/cache";
import {requireOwner} from "@/lib/auth";

export type Result={error?:string;message?:string;created?:{id:string;name:string;url:string}};
const route="/app/commerciaux";
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;

export async function saveAccess(_previous:Result,form:FormData):Promise<Result>{
  const {db}=await requireOwner();
  const op=form.get("op");
  if(op!=="create"&&op!=="edit"&&op!=="revoke"&&op!=="claim")return {error:"Opération inconnue."};
  const id=op==="create"?null:String(form.get("id")??"");
  if(id!==null&&!uuid.test(id))return {error:"Accès introuvable."};
  const name=String(form.get("name")??"").trim();
  if(!name||name.length>100||/[\u0000-\u001f]/.test(name))return {error:"Vérifiez le nom du commercial."};
  const slugs=Array.from(new Set(form.getAll("brand").map(String)));
  const pharmacies=Array.from(new Set(form.getAll("pharmacy").map(String)));
  if(pharmacies.some(id=>!uuid.test(id)))return {error:"Vérifiez les officines sélectionnées."};
  if(!slugs.length||slugs.length>100||slugs.some(s=>!/^[a-z0-9-]{1,80}$/.test(s)))
    return {error:"Sélectionnez au moins une marque autorisée."};
  const token=op==="create"||op==="claim"?randomBytes(32).toString("hex"):null;
  const hash=token?createHash("sha256").update(token).digest("hex"):null;
  const {data,error}=op==="claim"?await db.rpc("claim_sales_link",{p_id:id,p_hash:hash}):await db.rpc("manage_sales_link",{
    p_id:id,p_name:name,p_slugs:slugs,p_hash:hash,
    p_revoke:op==="revoke",p_pharmacies:pharmacies,
  });
  if(error||typeof data!=="string"||!uuid.test(data)||(op==="claim"&&data!==id))return {error:op==="claim"?"Lien indisponible ou déjà récupéré. Actualisez la page.":"Modification non confirmée. Actualisez les accès avant de réessayer."};
  revalidatePath(route);
  if(token)return {created:{id:data,name,url:"https://pro.tr1pharma.com/commercial/"+token}};
  return {message:op==="revoke"?"Accès révoqué.":"Marques enregistrées. Le lien reste identique."};
}

export async function decideOrder(_previous:Result,form:FormData):Promise<Result>{
  const {db}=await requireOwner();
  const id=String(form.get("id")??""),status=form.get("status");
  if(!uuid.test(id)||(status!=="approved"&&status!=="declined"))return {error:"Décision invalide."};
  const {error,data}=await db.rpc("review_sales_order",{p_id:id,p_status:status});
  revalidatePath(route);
  if(error||data!==true)return {error:"Décision non confirmée. Vérifiez le statut du bon avant de réessayer."};
  return {message:status==="approved"?"Bon validé en interne.":"Bon refusé."};
}
