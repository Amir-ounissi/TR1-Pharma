"use client";
import {useEffect,useRef,useState,type FormEvent} from "react";
import {ArrowRight,CheckCircle2,Printer} from "lucide-react";
import type {SalesOrderAction,SalesPharmacy} from "@/lib/catalogue/sales-order";
import type {RestrictedRequestSnapshot} from "@/lib/catalogue/restricted-request";
import type {CartQuantities} from "@/lib/catalogue/officine-cart";
import styles from "./officine-boutique.module.css";

const empty={pharmacyId:"",name:"",city:"",email:"",note:"",existing:"yes"};
type Fields=typeof empty;
type Receipt={reference:string;date:string;name:string;city:string;snapshot:RestrictedRequestSnapshot};
const money=(n:number)=>new Intl.NumberFormat("fr-FR",{style:"currency",currency:"EUR"}).format(n/100);
const unavailable="Transmission non confirmée. Votre panier est conservé. Réessayez sans modifier la commande.";

// Keep contact details, acknowledgements and retry state in memory above the cart dialog.
export function useSalesCheckout(action:SalesOrderAction|undefined,onSuccess:()=>void){
  const [fields,setFields]=useState<Fields>(empty);
  const [receipt,setReceipt]=useState<Receipt|null>(null);
  const [busy,setBusy]=useState(false),[error,setError]=useState("");
  const lock=useRef(false),attempt=useRef<{signature:string;nonce:string}|null>(null);
  function reset(){
    if(lock.current)return;
    attempt.current=null;setFields(empty);setError("");setReceipt(null);
  }
  function change(patch:Partial<Fields>){
    if(lock.current)return;
    setFields(f=>({...f,...patch}));setError("");
  }
  async function submit(snapshot:RestrictedRequestSnapshot,selection:CartQuantities,reorderBrands:string[]){
    if(!action||lock.current||receipt)return;
    lock.current=true;setBusy(true);setError("");
    try{
      const data=new FormData();
      for(const [key,value] of Object.entries(fields))data.set(key,value.trim());
      const basket=JSON.stringify({items:Object.entries(selection).map(([id,quantity])=>({id,quantity})),reorderBrands});
      const review=JSON.stringify(snapshot);
      const signature=JSON.stringify([fields,basket,review]);
      if(attempt.current?.signature!==signature)attempt.current={signature,nonce:crypto.randomUUID()};
      data.set("nonce",attempt.current.nonce);data.set("basket",basket);data.set("review",review);
      const result=await action(data);
      if(result.error||!result.code){setError(result.error||unavailable);return;}
      const date=new Intl.DateTimeFormat("fr-FR",{dateStyle:"long",timeZone:"Europe/Paris"}).format(new Date());
      setReceipt({reference:"TR1-"+result.code.slice(0,8).toUpperCase(),date,name:fields.name.trim(),city:fields.city.trim(),snapshot});
      setFields(empty);attempt.current=null;
      onSuccess();
    }catch{setError(unavailable);}
    finally{lock.current=false;setBusy(false);}
  }
  return {fields,change,receipt,busy,error,submit,reset,locked:()=>lock.current};
}
type Checkout=ReturnType<typeof useSalesCheckout>;

export function SalesCheckout({checkout,pharmacies,snapshot,selection,reorderBrands,blocked}:{
  checkout:Checkout;pharmacies:SalesPharmacy[];snapshot:RestrictedRequestSnapshot;selection:CartQuantities;reorderBrands:string[];blocked:boolean;
}){
  const {fields:f,change,busy,error,submit}=checkout;
  const [expanded,setExpanded]=useState(!!(error||busy||f.name||f.city));
  const form=useRef<HTMLFormElement>(null);
  const known=pharmacies.find(p=>p.id===f.pharmacyId);
  const existing=f.existing==="yes";
  const valid=f.name.trim().length>=2&&f.city.trim().length>=2&&(!f.pharmacyId||!!known)&&
    (existing&&!f.email.trim()||/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim()));
  useEffect(()=>{
    if(expanded)form.current?.scrollIntoView({block:"start"});
  },[expanded]);
  function send(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(valid&&!blocked&&!busy)void submit(snapshot,selection,reorderBrands);
  }
  if(!snapshot.brands.length)return null;
  return <>
    {expanded&&<form id="sales-order-form" ref={form} onSubmit={send} autoComplete="off" className={styles.requestForm+" mt-4 scroll-mt-14"}>
      <h3>Officine destinataire</h3>
      <fieldset disabled={busy} className="grid min-w-0 gap-3">
        <label>Pharmacie
          <select className="min-h-11 w-full min-w-0 max-w-full rounded-lg border border-[#d5dad6] bg-white px-2 text-base font-normal"
            value={f.pharmacyId||(existing?"existing":"new")} onChange={e=>{
              const id=e.target.value,selected=pharmacies.find(p=>p.id===id);
              change({...empty,pharmacyId:selected?.id??"",name:selected?.name??"",city:selected?.city??"",existing:id==="new"?"no":"yes"});
            }}>
            <option value="existing">{pharmacies.length?"Autre officine existante":"Officine existante"}</option>
            <option value="new">Nouvelle officine</option>
            {pharmacies.length>0&&<optgroup label="Officines autorisées">{pharmacies.map(p=><option key={p.id} value={p.id}>{p.name}{p.city?" · "+p.city:""}</option>)}</optgroup>}
          </select>
        </label>
        <div className="grid min-w-0 gap-3 sm:grid-cols-2">
          <label>Nom de l’officine<input required name="name" minLength={2} maxLength={150} readOnly={!!known} value={f.name} onChange={e=>change({name:e.target.value})}/></label>
          <label>Ville<input required name="city" minLength={2} maxLength={100} readOnly={!!known?.city} value={f.city} onChange={e=>change({city:e.target.value})}/></label>
        </div>
        <label>E-mail professionnel{existing?" (facultatif)":" (obligatoire)"}<input required={!existing} name="email" type="email" autoCapitalize="none" maxLength={254} value={f.email} onChange={e=>change({email:e.target.value})}/></label>
        <label>Note pour TR1 (facultative)<textarea name="note" rows={2} maxLength={500} value={f.note} onChange={e=>change({note:e.target.value})}/></label>
      </fieldset>
      <p>TR1 PHARMA vérifiera la commande, les tarifs et les frais de port. Aucun envoi automatique à l’officine ou aux marques.</p>
    </form>}
    <div className={styles.reviewFooter}>
      {error&&<p role="alert" className="mb-2 text-sm text-red-800">{error}</p>}
      {blocked&&<p className={styles.orderHint}>Vérifiez les quantités et les minimums avant de continuer.</p>}
      <div className={styles.reviewAction+" flex-wrap"}>
        <div><small>Achats hors port</small><strong>{money(snapshot.purchaseHtCents)} HT</strong></div>
        {expanded?<button key="send" className={styles.darkButton} type="submit" form="sales-order-form" disabled={!valid||busy||blocked}>
          {busy?"Transmission…":"Soumettre à TR1"}<ArrowRight size={16} aria-hidden="true"/>
        </button>:<button key="edit" type="button" className={styles.darkButton} disabled={blocked||busy} onClick={()=>setExpanded(true)}>Préparer le bon<ArrowRight size={16} aria-hidden="true"/></button>}
      </div>
    </div>
  </>;
}

export function SalesReceipt({receipt,onNew}:{receipt:Receipt;onNew:()=>void}){
  const doc=useRef<HTMLElement>(null),[failed,setFailed]=useState(false);
  const {reference,name,city,snapshot:s,date}=receipt;
  useEffect(()=>{doc.current?.closest("dialog")?.scrollTo(0,0);},[]);
  function print(){
    // Print in an empty document so browser headers cannot disclose the commercial URL.
    const paper=window.open("about:blank","_blank");
    if(!paper||!doc.current){setFailed(true);return;}
    try{
      paper.opener=null;
      const d=paper.document;
      d.title="TR1 PHARMA – "+reference;
      const css=d.createElement("style");
      css.textContent="@page{margin:14mm}body{margin:0;color:#142941;font:13px/1.45 system-ui,sans-serif;overflow-wrap:anywhere}h2{font-size:22px}h3{margin:18px 0 6px;break-after:avoid}p{margin:5px 0}article>section>div{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:start;gap:8px;break-inside:avoid;padding:8px 0;border-top:1px solid #d5dad6}small{display:block;color:#475569}strong{white-space:nowrap}article>footer{break-inside:avoid;border-top:2px solid #142941;margin-top:20px;padding-top:8px}";
      d.head.append(css);d.body.append(d.importNode(doc.current,true));
      paper.focus();paper.print();setFailed(false);
    }catch{setFailed(true);}
  }
  return <>
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#edf6ee] p-4 text-[#254237]">
      <strong role="status" className="flex items-center gap-2"><CheckCircle2 size={19}/>Commande reçue par TR1</strong>
      <button type="button" className={styles.darkButton} onClick={print}><Printer size={16}/> Imprimer / PDF</button>
    </div>
    {failed&&<p role="alert">Autorisez l’ouverture d’une fenêtre pour imprimer ce bon.</p>}
    <article ref={doc} className="grid gap-3 p-3 text-sm [overflow-wrap:anywhere]">
      <h2 className="text-xl font-bold">Bon de commande · {reference}</h2>
      <p>TR1 PHARMA · {date} · En attente de validation</p>
      <p><b>{name}</b> · {city}</p>
      {s.brands.map(b=><section key={b.slug}>
        <h3 className="mb-2 font-semibold">{b.name}{b.mode==="implantation"?" · Implantation":b.mode==="reassort"?" · Réassort":""}</h3>
        {b.items.map(i=><div key={i.id} className="flex flex-wrap justify-between gap-2 border-t border-[#d5dad6] py-2">
          <div>{i.name}<small className="block text-[#526474]">{i.ean?"EAN "+i.ean+" · ":i.id.startsWith("vog:")?i.id.slice(4)+" · ":""}{i.paid} × {money(i.unitHtCents)} HT{i.free?" + "+i.free+" offerte(s)":""}</small></div>
          <strong>{money(i.amountHtCents)} HT</strong>
        </div>)}
        <p className="text-right font-semibold">Sous-total {b.name} · {money(b.purchaseHtCents)} HT</p>
      </section>)}
      <footer className="grid gap-2 border-t-2 border-[#142941] pt-3">
        <p>{s.paid} unité(s) facturée(s) · {s.free} offerte(s)</p>
        <p><strong>Total hors port · {money(s.purchaseHtCents)} HT</strong></p>
        {s.shipping.map((x,i)=><p key={i}>Livraison {x.name} · {x.leftHtCents===0?"Franco atteint":x.feeHtCents!==null?money(x.feeHtCents)+" HT":"Port à confirmer"}</p>)}
        <p>Tarifs, disponibilités et livraison à confirmer par TR1 PHARMA. Aucune commande transmise au laboratoire.</p>
      </footer>
    </article>
    <button type="button" className={styles.darkButton} onClick={onNew}>Nouvelle commande <ArrowRight size={16}/></button>
  </>;
}
