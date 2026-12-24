"use client";
import {useRef,useState,type FormEvent} from "react";
import Link from "next/link";
import {ArrowRight,CheckCircle2} from "lucide-react";
import {basketHints,brandTerms,validPick} from "@/lib/catalogue/implantation";
import {ProductImage} from "../product-image";
import {PublicShareSource} from "../public-share-source";
import {useBasket,setBasket} from "../basket-controls";
import type {OrderProduct} from "./directory";
import {submitBasket} from "./action";
import ui from "../order.module.css";

export function Checkout({products}:{products:OrderProduct[]}){
 const {qty,ready}=useBasket();
 const [purpose,choose]=useState("Implantation"),[busy,lock]=useState(false),[error,warn]=useState("");
 const [invalidFields,track]=useState<Record<string,boolean>>({});
 const [receipt,done]=useState<{reference:string;lines:string[]}|null>(null);
 const attempt=useRef({key:"",nonce:"",pending:false});
 const lines=products.filter(i=>Object.hasOwn(qty,i.id)).map(i=>({...i,qty:qty[i.id]}));
 const stale=Object.keys(qty).filter(id=>!lines.some(i=>i.id===id));
 const brands=Array.from(new Set(lines.map(i=>i.slug)));
 const hints=basketHints(lines);
 const reorder=purpose==="Réassort";
 const invalid=lines.some(i=>invalidFields[i.id]||!validPick(i.rule,i.qty));
 const blocked=!!stale.length||invalid||!!hints.missingMasks||(!reorder&&!!hints.missing)||!lines.length;
 async function send(e:FormEvent<HTMLFormElement>){
  e.preventDefault();
  if(busy||blocked||attempt.current.pending)return;
  const form=new FormData(e.currentTarget);
  const input={pharmacy:form.get("pharmacy"),contact:form.get("contact"),email:form.get("email"),city:form.get("city"),
    phone:form.get("phone"),website:form.get("website"),share:form.get("public_share_code"),note:form.get("note"),purpose,
    lines:lines.map(({id,qty})=>({id,qty}))};
  const key=JSON.stringify(input);
  if(attempt.current.key!==key)attempt.current={key,nonce:crypto.randomUUID(),pending:false};
  attempt.current.pending=true;warn("");lock(true);
  try{
   const result=await submitBasket({...input,nonce:attempt.current.nonce});
   if("error" in result){warn(result.error);return}
   done({reference:result.reference,lines:lines.map(i=>i.brand+" · "+i.qty+" × "+i.name+" "+(i.format||""))});
   setBasket({},true);window.scrollTo(0,0);
  }catch{warn("Enregistrement non confirmé. Votre sélection est conservée. Si nécessaire, contactez TR1 avec la référence "+attempt.current.nonce.slice(0,8).toUpperCase()+".")}
  finally{lock(false);attempt.current.pending=false}
 }
 if(!ready)return <p role="status">Ouverture du panier…</p>;
 if(receipt)return <div className={ui.group} role="status">
  <PublicShareSource completed initialCode=""/><CheckCircle2 color="#2f7554" size={32}/><h1>Demande enregistrée</h1>
  <p>Référence <strong>{receipt.reference}</strong>. TR1 vous recontactera pour vérifier les conditions avant votre accord définitif. Aucune commande n’est envoyée automatiquement au fournisseur.</p>
  <ul className="my-5 space-y-2 text-sm">{receipt.lines.map((l,i)=><li key={i}>{l}</li>)}</ul>
  <button className={ui.pack} onClick={()=>window.print()}>Imprimer le récapitulatif</button>
 </div>;
 if(!lines.length&&!stale.length)return <section className={ui.group}>
  <h1>Votre panier est vide</h1>
  <p>Ouvrez une marque et ajoutez les quantités souhaitées. Vous pouvez réunir plusieurs marques dans une seule demande.</p>
  <Link href="/vitrine/officines" className={ui.cta+" mt-5"}>Voir les marques et conditions <ArrowRight size={16}/></Link>
  <p className="mt-4"><Link className="underline" href="/catalogue/connexion">Retrouver mon panier professionnel et mes tarifs HT</Link></p>
 </section>;
 return <>
  <h1>Votre demande de commande</h1>
  <p className="text-sm">{lines.length} référence{lines.length>1?"s":""} · {invalid?"Quantités à vérifier":lines.reduce((n,i)=>n+i.qty,0)+" u."} · Sans paiement en ligne</p>
  <form className={ui.columns} onSubmit={send} onChange={()=>warn("")}>
   <fieldset disabled={busy} className="min-w-0">
    {stale.length>0&&<div role="alert" className={ui.error}>{stale.length} référence(s) ne sont plus disponibles. <button className="underline" type="button" onClick={()=>setBasket(Object.fromEntries(stale.map(id=>[id,0])))}>Retirer les références indisponibles</button></div>}
    {brands.map(slug=>{
     const list=lines.filter(i=>i.slug===slug);
     const [label,detail]=brandTerms(slug);
     return <section key={slug} className={ui.group}>
       <h2>{list[0].brand}</h2><p>{reorder&&slug==="vk-swiss"?"Réassort par 6. Conditions à confirmer avec TR1.":label+". "+detail}</p>
       {list.map(i=><div key={i.id} className={ui.row}>
        <div><ProductImage compact productId={i.id} src={i.photo} name={i.name}/></div>
        <div><Link href={"/vitrine/brands/"+slug+"/produits/"+i.id}><strong>{i.name}</strong></Link>
         <small>{[i.format,i.ean].filter(Boolean).join(" · ")}</small>
         <small>{i.slug==="biodance"&&i.rule.min===1?"Par 4 au total":"Minimum "+i.rule.min+" u."}{i.rule.step>1?" · par "+i.rule.step:""}</small>
         <button type="button" aria-label={"Retirer "+i.name} onClick={()=>{track(old=>({...old,[i.id]:false}));setBasket({[i.id]:0})}}>Retirer</button>
        </div>
        <label><small>Quantité</small><input type="number" inputMode="numeric" required aria-label={"Quantité de "+i.name} min={i.rule.min} max={5000} step={i.rule.step} defaultValue={i.qty}
          onChange={e=>{const n=e.target.valueAsNumber;track(old=>({...old,[i.id]:!validPick(i.rule,n)}));if(Number.isInteger(n)&&n>=1&&n<=5000)setBasket({[i.id]:n})}}/></label>
       </div>)}
       {slug==="biodance"&&!!hints.missingMasks&&<p role="alert" className={ui.error}>Total par multiple de 4. Ajoutez encore {hints.missingMasks} masque{hints.missingMasks>1?"s":""}.</p>}
       <Link className="mt-3 inline-flex min-h-10 items-center text-sm font-bold underline" href={"/vitrine/brands/"+slug+"#assortiment"}>Compléter la gamme</Link>
     </section>
    })}
    <Link href="/vitrine/officines" className={ui.pack}>Ajouter une autre marque</Link>
   </fieldset>
   <fieldset className={ui.form} disabled={busy}>
    <h2>Coordonnées de l’officine</h2>
    <p>TR1 vous communiquera les prix d’achat HT, les éventuels frais de port et les disponibilités. La commande ne sera définitive qu’après votre accord et la confirmation de la marque.</p>
    <label>Type de demande<select value={purpose} onChange={e=>choose(e.target.value)}><option>Implantation</option><option>Réassort</option><option>Implantation et réassort</option></select></label>
    {hints.notes.filter(n=>!reorder||!n.startsWith("VK Swiss")).map(n=><div key={n} role="status" className={n.includes("Ajoutez")?ui.error:ui.notice}>{n}</div>)}
    {invalid&&<div className={ui.error} role="alert">Vérifiez les minimums et multiples de chaque référence.</div>}
    <label>Pharmacie<input name="pharmacy" autoComplete="organization" required minLength={2} maxLength={180}/></label>
    <label>Ville<input name="city" autoComplete="address-level2" required minLength={2} maxLength={120}/></label>
    <label>Prénom et nom<input name="contact" autoComplete="name" required minLength={2} maxLength={120}/></label>
    <label>E-mail professionnel<input name="email" autoComplete="email" type="email" required maxLength={254}/></label>
    <label>Téléphone (facultatif)<input name="phone" type="tel" autoComplete="tel" maxLength={30}/></label>
    <label>Précisions (facultatif)<textarea name="note" maxLength={800} rows={2} placeholder="Date de livraison souhaitée, marques déjà présentes…"/></label>
    <input type="hidden" name="website" value=""/><PublicShareSource initialCode="" completed={false}/>
    {error&&<div role="alert" className={ui.error}>{error}</div>}
    <button className={ui.submit} disabled={busy||blocked} type="submit">{busy?"Enregistrement…":"Envoyer ma demande à TR1"}<ArrowRight size={16}/></button>
    <small className={ui.quiet}>Votre panier reste dans cet onglet. Le panier professionnel est distinct. Vos coordonnées servent au traitement de la demande. <Link className="underline" href="/politique-de-confidentialite">Confidentialité</Link></small>
   </fieldset>
  </form>
 </>;
}
