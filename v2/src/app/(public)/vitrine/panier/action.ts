"use server";
import {z} from "zod";
import {revalidatePath} from "next/cache";
import {shareCodePattern} from "@/lib/public-catalogue-links";
import {basketHints,validPick} from "@/lib/catalogue/implantation";
import {orderDirectory} from "./directory";

const request=z.object({
 pharmacy:z.string().trim().min(2).max(180),contact:z.string().trim().min(2).max(120),city:z.string().trim().min(2).max(120),
 email:z.string().trim().pipe(z.email().max(254)),phone:z.string().trim().max(30),note:z.string().trim().max(800),
 purpose:z.enum(["Implantation","Réassort","Implantation et réassort"]),nonce:z.uuid(),website:z.literal(""),
 share:z.string().max(64),lines:z.array(z.object({id:z.uuid(),qty:z.number().int().min(1).max(5000)})).min(1).max(100)
});
export async function submitBasket(input:unknown):Promise<{error:string}|{reference:string}>{
 const parsed=request.safeParse(input);
 if(!parsed.success)return {error:"Vérifiez les coordonnées de l’officine et les quantités indiquées."};
 const p=parsed.data;
 const source=await orderDirectory();
 if(!source)return {error:"Catalogue momentanément indisponible. Votre panier est conservé."};
 const selected=p.lines.flatMap(({id,qty})=>{
   const item=source.items.find(i=>i.id===id);
   if(!item||!validPick(item.rule,qty))return [];
   return [{...item,qty}];
 });
 if(new Set(selected.map(i=>i.id)).size!==p.lines.length)return {error:"Une référence ou un conditionnement a changé. Actualisez votre panier avant de continuer."};
 const {missing,notes,missingMasks}=basketHints(selected);
 if(missingMasks)return {error:"Pour Biodance, le nombre total de masques doit être un multiple de 4."};
 if(missing&&p.purpose!=="Réassort")return {error:"Le minimum de première commande VK Swiss est de 24 unités panachées."};
 const slugs=Array.from(new Set(selected.map(i=>i.slug)));
 const detail=[ "[TR1 commande "+p.nonce+"]",p.purpose+" · Demande à confirmer avec l’officine",
  ...selected.map(i=>i.brand+" · "+i.qty+" × "+i.name+" "+(i.format||"")+" · "+(i.ean||i.id)),
  ...(p.purpose==="Réassort"?notes.filter(n=>!n.startsWith("VK Swiss")):notes),
  p.phone?"Téléphone de l’officine "+p.phone:"",p.note?"Message de l’officine\n"+p.note:""
 ].filter(Boolean).join("\n");
 if(detail.length>40000)return {error:"Répartissez votre sélection en deux paniers pour conserver tout le détail."};
 const {data,error}=await source.db.rpc("submit_public_brand_selection",{
  p_brand_slugs:slugs,p_pharmacy_name:p.pharmacy,p_contact_name:p.contact,p_email:p.email,p_city:p.city,
  p_note:detail,p_honeypot:"",p_share_code:shareCodePattern.test(p.share)?p.share:null,
  p_selection:selected.map(i=>({product_id:i.id,quantity:i.qty}))
 });
 if(error?.message==="Trop de demandes")return {error:"Plusieurs demandes ont déjà été reçues. Patientez 15 minutes. Votre panier reste disponible."};
 if(error?.code==="23505")return {error:"Cette référence de demande a déjà été enregistrée. Contactez TR1 avant tout nouvel envoi. Réf. "+p.nonce.slice(0,8).toUpperCase()};
 if(error||typeof data!=="string"||!z.uuid().safeParse(data).success)return {error:"Enregistrement non confirmé. Votre panier est conservé. Vérifiez avec TR1 avant de renouveler la demande."};
 revalidatePath("/app/catalogue-public");revalidatePath("/app");
 return {reference:p.nonce.slice(0,8).toUpperCase()};
}
