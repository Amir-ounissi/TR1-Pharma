"use server";

import {createHmac} from "node:crypto";
import {revalidatePath} from "next/cache";
import {z} from "zod";
import {salesInventory} from "@/lib/catalogue/sales-inventory.server";
import {restrictedRequestSnapshot} from "@/lib/catalogue/restricted-request";
import {maxRestrictedReferences} from "@/lib/catalogue/restricted-draft-storage";
import {guidedCart} from "@/lib/catalogue/officine-cart";

const unavailable="Enregistrement non confirmé. Gardez ce panier et réessayez.";
const office=z.object({
  pharmacyId:z.union([z.uuid(),z.literal("")]),existing:z.enum(["yes","no"]),
  name:z.string().trim().min(2).max(150).regex(/^[^\x00-\x1f]+$/),
  city:z.string().trim().min(2).max(100).regex(/^[^\x00-\x1f]+$/),
  email:z.union([z.email().max(254),z.literal("")]),note:z.string().trim().max(500),nonce:z.uuid(),
});
const basket=z.object({
  items:z.array(z.object({id:z.string().min(1).max(128),quantity:z.number().int().min(1).max(5000)})).min(1).max(maxRestrictedReferences),
  reorderBrands:z.array(z.string().max(80)).max(25),
});

export async function submitSalesOrder(token:string, form:FormData):Promise<{code?:string;error?:string}> {
  const key=process.env.TR1_RESTRICTED_REQUEST_KEY;
  if(!key||!/^[a-f0-9]{64}$/.test(key)||typeof token!=="string"||!/^[a-f0-9]{64}$/.test(token)||!(form instanceof FormData))
    return {error:unavailable};
  const info=office.safeParse(Object.fromEntries(Object.keys(office.shape).map(k=>[k,form.get(k)??""])));
  if(!info.success)return {error:"Vérifiez le nom, la ville et les coordonnées de l’officine."};
  const {name,city,email,note,pharmacyId,existing,nonce}=info.data;
  if(existing==="no"&&(!email||pharmacyId))return {error:"Indiquez l’adresse e-mail de la nouvelle officine."};
  const raw=form.get("basket"),expected=form.get("review");
  if(typeof raw!=="string"||raw.length>22000||typeof expected!=="string"||expected.length>80000)
    return {error:"Sélection trop longue ou incomplète."};
  let input:unknown;
  try {input=JSON.parse(raw);} catch {return {error:"Sélection illisible."};}
  const parsed=basket.safeParse(input);
  if(!parsed.success)return {error:"Vérifiez les lignes de commande."};
  const {items,reorderBrands}=parsed.data;
  if(items.length!==new Set(items.map(l=>l.id)).size)return {error:"Une référence est en double."};
  try {
    const source=await salesInventory(token);
    if(!source)return {error:"Accès expiré ou révoqué. Contactez TR1."};
    const {db,inventory,grant}=source;
    if(pharmacyId&&!grant.pharmacies.some(p=>p.id===pharmacyId&&p.name.trim()===name&&(!p.city?.trim()||p.city.trim()===city)))
      return {error:"Cette officine n’est plus disponible. Rechargez votre catalogue."};
    const allowed=new Set(inventory.products.map(p=>p.id));
    if(items.some(l=>!allowed.has(l.id))||reorderBrands.some(slug=>!inventory.brands.some(b=>b.slug===slug&&b.implantation)))
      return {error:"Une marque ou une référence n’est plus disponible. Rechargez le catalogue."};
    const selection=Object.fromEntries(items.map(l=>[l.id,l.quantity]));
    const cart=guidedCart(inventory.products,inventory.brands,selection,inventory.freight,{reorderBrands});
    if(cart.invalid||cart.knownMinimumBlocked||cart.references!==items.length)
      return {error:"Vérifiez les quantités, les colis et les minimums de commande."};
    const snapshot=restrictedRequestSnapshot(cart);
    if(JSON.stringify(snapshot)!==expected)return {error:"Les tarifs ou conditions ont évolué. Actualisez le catalogue et vérifiez le total."};
    const payload=JSON.stringify({nonce,pharmacy:{id:pharmacyId||null,name,city,email:email.toLowerCase(),note,existing:existing==="yes"},snapshot});
    const issued=Math.floor(Date.now()/1000);
    const signature=createHmac("sha256",key).update("tr1-sales-order-v1."+token+"."+issued+"."+payload).digest("hex");
    const result=await db.rpc("receive_sales_order",{p_token:token,p_payload:payload,p_issued:issued,p_signature:signature});
    if(result.error?.message==="sales_limit")return {error:"Plusieurs bons viennent d’être reçus. Réessayez dans quelques minutes."};
    if(result.error?.message==="invalid_scope"||result.error?.message==="invalid_link")
      return {error:"Accès modifié. Rechargez le catalogue avant de reprendre cette commande."};
    if(result.error||typeof result.data!=="string"||!z.uuid().safeParse(result.data).success)return {error:unavailable};
    revalidatePath("/app/commerciaux");
    return {code:result.data};
  }catch{return {error:unavailable};}
}
