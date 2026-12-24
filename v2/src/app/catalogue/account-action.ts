"use server";
import {z} from "zod";
import {revalidatePath} from "next/cache";
import {accountInventory} from "@/lib/catalogue/account-inventory";
import {summary,requestBody} from "@/lib/catalogue/account-cart";

const input=z.object({kind:z.enum(["quote","order"]).default("quote"),key:z.string().length(64),nonce:z.uuid(),note:z.string().trim().max(350),review:z.string().max(70000),
 selection:z.record(z.string().min(1).max(130),z.number().int().min(1).max(5000))});
export async function sendQuote(value:unknown){
 const parsed=input.safeParse(value);
 if(!parsed.success)return {error:"Vérifiez les lignes de votre demande."};
 const {kind,key,nonce,note,review,selection}=parsed.data;
 const source=await accountInventory();
 if(!source||source.key!==key)return {error:"Officine ou session modifiée. Rechargez la page."};
 const {data,pharmacyId,db,user}=source;
 const order=summary(data,selection);
 if(order.invalid||!order.lines.length||order.lines.length>100||order.review!==review||order.cart.knownMinimumBlocked)
  return {error:"Les quantités ou les conditions ont changé. Actualisez le catalogue avant de confirmer."};
 if(kind==="order"&&!order.orderAllowed)
  return {error:"Certaines références sont uniquement disponibles sur devis. Vérifiez le panier ou demandez un devis."};
 const body=requestBody(data,order,note,kind);
 if(body.length>4000)return {error:"Le détail dépasse la capacité du message. Réduisez la note ou séparez la sélection en deux demandes."};
 const names=[...new Set(order.lines.map(l=>l.item.brand))];
 const payload={pharmacy_id:pharmacyId,
   category:order.lines.every(l=>data.brands.find(b=>b.slug===l.item.slug)?.installed)?"reorder":"implantation",
   subject:(kind==="order"?"Commande catalogue · ":"Devis catalogue · ")+order.lines.length+" réf. · "+nonce.slice(0,16),
   brand_label:names.join(", ").length<=120?names.join(", "):names.length+" marques",body};
 const {error,data:inserted}=await db.from("pharmacy_support_requests").insert(payload).select("id").single();
 let code=inserted?.id;
 if(error?.code==="23505"){
  const prior=await db.from("pharmacy_support_requests").select("id,body").eq("subject",payload.subject).eq("created_by",user.id).eq("pharmacy_id",pharmacyId).maybeSingle();
  if(prior.data?.body!==body)return {error:"Cette demande existe déjà. Vérifiez votre historique."};
  code=prior.data.id;
 }else if(error)return {error:"Enregistrement non confirmé. Votre panier est conservé. Vérifiez vos demandes avant de réessayer."};
 if(!code)return {error:"Référence indisponible. Vérifiez vos demandes avant de réessayer."};
 for(const path of ["/catalogue/mes-demandes","/catalogue/contact","/app/relation-client"])revalidatePath(path);
 return {code:code as string};
}
