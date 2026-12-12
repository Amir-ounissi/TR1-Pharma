"use server";

import {createHmac} from "node:crypto";
import {revalidatePath} from "next/cache";
import {z} from "zod";
import {createServerSupabase} from "@/lib/supabase/server";
import {catalogueFreightGroups} from "@/lib/catalogue/officine-freight.server";
import {restrictedCommercialInventory,type RestrictedPresentationData} from "@/lib/catalogue/restricted-commercial-inventory";
import {restrictedRequestSnapshot,type RestrictedRequestState} from "@/lib/catalogue/restricted-request";
import {maxRestrictedReferences} from "@/lib/catalogue/restricted-draft-storage";
import {guidedCart} from "@/lib/catalogue/officine-cart";

const tokenPattern=/^[a-f0-9]{64}$/;
const keyPattern=/^[a-f0-9]{64}$/;
const contact=z.object({name:z.string().trim().min(2).max(120),email:z.email().max(254),note:z.string().trim().max(600)});
const basket=z.object({
  items:z.array(z.object({id:z.string().min(1).max(128),quantity:z.number().int().min(1).max(5000)})).min(1).max(maxRestrictedReferences),
  reorderBrands:z.array(z.string().max(50)).max(8),
});
const unavailable="L’envoi n’a pas pu être confirmé. Vous pouvez réessayer ou copier la sélection.";

export async function transmitRestrictedRequest(token:string,_previous:RestrictedRequestState,form:FormData):Promise<RestrictedRequestState>{
  const key=process.env.TR1_RESTRICTED_REQUEST_KEY;
  if(!tokenPattern.test(token))return {error:"Ce lien n’est plus disponible."};
  if(!key||!keyPattern.test(key))return {error:unavailable};
  if(form.get("website"))return {error:unavailable};
  const person=contact.safeParse({name:form.get("name"),email:String(form.get("email")??"").trim().toLowerCase(),note:form.get("note")??""});
  if(!person.success)return {error:"Vérifiez votre nom, votre e-mail professionnel et la longueur de votre message."};
  const raw=form.get("basket"),expected=form.get("review");
  if(typeof raw!=="string"||raw.length>22000||typeof expected!=="string"||expected.length>80000)return {error:"La sélection n’a pas pu être lue."};
  let parsed:unknown;
  try {parsed=JSON.parse(raw);} catch {return {error:"La sélection n’a pas pu être lue."};}
  const picked=basket.safeParse(parsed);
  if(!picked.success||new Set(picked.data.items.map(x=>x.id)).size!==picked.data.items.length)return {error:"La sélection contient des quantités ou des références à vérifier."};
  try{
    const db=await createServerSupabase();
    if(!db)return {error:unavailable};
    const access=await db.rpc("catalogue_link_data",{p_token:token});
    if(access.error)return {error:unavailable};
    const data=access.data as RestrictedPresentationData|null;
    if(data?.mode!=="presentation_without_korean_terms"||!(Date.parse(data.expires_at)>Date.now()))return {error:"Ce lien privé a expiré ou a été révoqué. Contactez TR1 PHARMA."};
    const publicCatalogue=await db.rpc("public_catalogue_data");
    if(publicCatalogue.error)return {error:unavailable};
    const publicRows=(publicCatalogue.data as {products?:unknown[]}|null)?.products;
    const inventory=restrictedCommercialInventory(data,catalogueFreightGroups(),Array.isArray(publicRows)?publicRows:[]);
    const available=new Set(inventory.products.map(x=>x.id));
    if(picked.data.items.some(x=>!available.has(x.id)))return {error:"Une référence n’est plus sélectionnable. Actualisez le catalogue pour revoir le panier."};
    const enabledModes=new Set(inventory.brands.filter(b=>b.implantation).map(b=>b.slug));
    if(picked.data.reorderBrands.some(x=>!enabledModes.has(x)))return {error:"Le type de demande d’une marque est à vérifier."};
    const selection=Object.fromEntries(picked.data.items.map(x=>[x.id,x.quantity]));
    const cart=guidedCart(inventory.products,inventory.brands,selection,inventory.freight,{reorderBrands:picked.data.reorderBrands});
    if(cart.invalid||cart.knownMinimumBlocked||cart.references!==picked.data.items.length)return {error:"Vérifiez les lots, les quantités et les minimums avant de transmettre."};
    const snapshot=restrictedRequestSnapshot(cart),review=JSON.stringify(snapshot);
    if(expected!==review)return {error:"Les prix ou les conditions ont changé. Actualisez cette page pour vérifier le panier avant de le transmettre."};
    const payload=JSON.stringify({contact:person.data,snapshot});
    const issued=Math.floor(Date.now()/1000);
    const signature=createHmac("sha256",key).update(token+"."+issued+"."+payload).digest("hex");
    const result=await db.rpc("receive_restricted_catalogue_request",{p_token:token,p_payload:payload,p_issued:issued,p_signature:signature});
    if(result.error?.message==="restricted_request_rate_limited")return {error:"Plusieurs demandes ont déjà été reçues. Patientez avant de réessayer."};
    if(result.error?.message==="restricted_request_expired")return {error:"Ce lien privé a expiré ou a été révoqué. Contactez TR1 PHARMA."};
    if(result.error||typeof result.data!=="string"||!/^[a-f0-9-]{36}$/i.test(result.data))return {error:unavailable};
    revalidatePath("/app/catalogue-public");
    return {code:result.data.replaceAll("-","").slice(0,12).toUpperCase(),review};
  }catch{return {error:unavailable};}
}
