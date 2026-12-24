"use client";
import Link from "next/link";
import {useState,useSyncExternalStore} from "react";
import {Check,Plus,ShoppingBag,Trash2} from "lucide-react";
import {eligibility,introductionOnly} from "@/lib/catalogue/implantation";
import {implantationHref} from "./implantation-link";
import ui from "./order.module.css";

type Quantities=Record<string,number>;
const key="tr1-officine-public-v1",event="tr1-public-cart";
let fallback:string|null=null;
function snapshot(){
 if(fallback!==null)return fallback;
 try{return sessionStorage.getItem(key)??"{}"}catch{return "{}"}
}
function subscribe(cb:()=>void){window.addEventListener(event,cb);return ()=>window.removeEventListener(event,cb)}
function decode(raw:string):Quantities{
 try{
  const x:unknown=JSON.parse(raw);
  if(x&&typeof x==="object"&&!Array.isArray(x))return Object.fromEntries(Object.entries(x).filter(([id,n])=>/^[a-f0-9-]{36}$/.test(id)&&Number.isSafeInteger(n)&&n>0&&n<=5000));
 }catch{}
 return {};
}
export function useBasket(){
 const raw=useSyncExternalStore(subscribe,snapshot,()=>"");
 return {qty:decode(raw),ready:!!raw};
}
export function setBasket(changes:Quantities,clear=false){
 const next=clear?{} as Quantities:decode(snapshot());
 for(const [id,n] of Object.entries(changes)){
  if(n>0)next[id]=n;else delete next[id];
 }
 if(Object.keys(next).length>100)return false;
 const raw=JSON.stringify(next);
 try{sessionStorage.setItem(key,raw);fallback=null}catch{fallback=raw}
 window.dispatchEvent(new Event(event));return true;
}
export function BasketLink({floating=false}:{floating?:boolean}){
 const {qty}=useBasket(),count=Object.keys(qty).length;
 if(floating&&!count)return null;
 return <Link href="/vitrine/panier" className={floating?ui.float:ui.basket} aria-label={"Mon panier, "+count+(count===1?" référence":" références")}><ShoppingBag size={17}/><span aria-live="polite">{floating?"Voir le panier":"Panier"}{count?" ("+count+")":""}</span></Link>;
}
export function AddProduct({slug,id,name,ean,requestable}:{slug:string;id:string;name:string;ean:string|null;requestable?:boolean}){
 const {qty,ready}=useBasket(),[full,limit]=useState(false);
 const rule=eligibility(slug,ean,requestable);
 if(slug==="vog-protect")return <Link className={ui.add} href="/catalogue?marque=vog-protect">Accès pro</Link>;
 if(introductionOnly(slug))return <Link href={implantationHref(slug,id)} className={ui.add}>Me renseigner</Link>;
 if(!rule)return <span className={ui.quiet}>{requestable===false?"Consultation uniquement":"Disponibilité à vérifier"}</span>;
 const n=qty[id]??0;
 const start=slug==="biodance"&&rule.min===1?4:rule.min;
 function set(value:number){limit(!setBasket({[id]:value}))}
 return <>{n?<div className={ui.stepper}>
   <button type="button" onClick={()=>set(n<=rule.min?0:n-rule.step)} aria-label={(n<=rule.min?"Retirer ":"Diminuer ")+name}>{n<=rule.min?<Trash2 size={15}/>:"−"}</button>
   <Link href="/vitrine/panier" aria-label={n+(n===1?" unité":" unités")+" au panier, voir le panier"}>{n} u.</Link>
   <button type="button" disabled={n+rule.step>5000} onClick={()=>set(n+rule.step)} aria-label={"Augmenter "+name}><Plus size={16}/></button>
  </div>:<button className={ui.add} type="button" disabled={!ready} onClick={()=>set(start)} aria-label={"Ajouter "+start+(start===1?" unité de ":" unités de ")+name}><Plus size={15}/> Ajouter {start} u.</button>}
  {full&&<p role="alert" className={ui.error}>100 références maximum. <Link href="/vitrine/panier">Voir le panier</Link></p>}
 </>;
}
export function VkPack({ids}:{ids:string[]}){
 const {qty,ready}=useBasket(),[full,limit]=useState(false);
 if(ids.length!==6)return null;
 const complete=ids.every(id=>qty[id]>=12);
 if(complete)return <Link className={ui.pack} href="/vitrine/panier"><Check size={16}/> Implantation au panier</Link>;
 return <div><button type="button" disabled={!ready} className={ui.pack} onClick={()=>limit(!setBasket(Object.fromEntries(ids.map(id=>[id,Math.max(12,qty[id]||0)]))))}>{ids.some(id=>qty[id])?"Compléter à 12 par référence":"Ajouter les 72 unités"}</button>{full&&<p role="alert">100 références maximum par panier.</p>}</div>;
}
