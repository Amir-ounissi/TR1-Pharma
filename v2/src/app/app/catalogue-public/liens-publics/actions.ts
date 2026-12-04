"use server";

import {randomBytes} from "node:crypto";
import {revalidatePath} from "next/cache";
import {z} from "zod";
import {requireOwner} from "@/lib/auth";
import {makePublicCatalogueShareUrl} from "@/lib/public-catalogue-links";

export type PublicShareState = {error?:string;url?:string;label?:string};
const path="/app/catalogue-public/liens-publics";

export async function createPublicShareLink(_state:PublicShareState,form:FormData):Promise<PublicShareState> {
  const {db}=await requireOwner();
  const inputs=z.object({
    pharmacyId:z.union([z.uuid(),z.literal("")]),
    label:z.string().trim().max(120),
  }).safeParse({pharmacyId:form.get("pharmacyId")??"",label:form.get("label")??""});
  if(!inputs.success)return {error:"Vérifie le nom ou l’officine sélectionnée."};

  const {pharmacyId}=inputs.data;
  let label=inputs.data.label;
  if(pharmacyId){
    const p=await db.from("pharmacies").select("name,city").eq("id",pharmacyId).maybeSingle();
    if(p.error||!p.data)return {error:"Officine introuvable."};
    label=[p.data.name,p.data.city].filter(Boolean).join(" · ").slice(0,120);
  }
  if(label.trim().length<2)return {error:"Sélectionne une officine ou donne un nom au lien."};

  const findActive=()=>{
    const query=db.from("public_catalogue_share_links").select("code,label").is("revoked_at",null);
    return pharmacyId?query.eq("pharmacy_id",pharmacyId).maybeSingle():query.is("pharmacy_id",null).eq("label",label).order("created_at",{ascending:false}).limit(1).maybeSingle();
  };
  const existing=await findActive();
  if(existing.error)return {error:"Les liens existants n’ont pas pu être vérifiés."};
  if(existing.data)return {label:existing.data.label,url:makePublicCatalogueShareUrl(existing.data.code)};

  const {data,error}=await db.from("public_catalogue_share_links").insert({
    code:randomBytes(32).toString("hex"),
    label,
    pharmacy_id:pharmacyId||null,
  }).select("code,label").single();
  if(error?.code==="23505"){
    const current=await findActive();
    if(current.data)return {label:current.data.label,url:makePublicCatalogueShareUrl(current.data.code)};
  }
  if(error||!data)return {error:"Le lien n’a pas pu être créé. Réessaie depuis la liste."};
  revalidatePath(path);
  return {label:data.label,url:makePublicCatalogueShareUrl(data.code)};
}

export async function stopPublicShareAttribution(form:FormData) {
  const {db}=await requireOwner();
  const parsed=z.uuid().safeParse(form.get("id"));
  if(!parsed.success)throw new Error("Lien introuvable.");
  const {error}=await db.from("public_catalogue_share_links").update({revoked_at:new Date().toISOString()}).eq("id",parsed.data).is("revoked_at",null);
  if(error)throw new Error("Impossible de désactiver le rattachement.");
  revalidatePath(path);
}
