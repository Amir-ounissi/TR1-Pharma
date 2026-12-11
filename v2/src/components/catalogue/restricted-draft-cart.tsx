"use client";

import {createContext,useContext,useState,type ReactNode} from "react";
import {ShoppingBag, Plus} from "lucide-react";
import {GuidedOfficineCart} from "./guided-officine-cart";
import {guidedCart,priceChoices,type CartQuantities,type FreightGroup,type OfficineBrand,type OfficineProduct} from "@/lib/catalogue/officine-cart";

type DraftState={products:OfficineProduct[];brands:OfficineBrand[];freight:FreightGroup[];selection:CartQuantities;set:(id:string,n:number)=>void;};
const Context=createContext<DraftState|null>(null);

/* Only consume the catalogue projection that is already scoped by the private invitation. */
export function RestrictedDraftProvider({products,brands,freight=[],initial={},children}:{products:OfficineProduct[];brands:OfficineBrand[];freight?:FreightGroup[];initial?:CartQuantities;children:ReactNode}){
  const [selection,setSelection]=useState<CartQuantities>(initial);
  function set(id:string,n:number){
    if(!Number.isSafeInteger(n)||n<0||n>5000||!products.some(p=>p.id===id))return;
    setSelection(previous=>{
      const next={...previous};
      if(n===0)delete next[id];else next[id]=n;
      return next;
    });
  }
  return <Context.Provider value={{products,brands,freight,selection,set}}>{children}</Context.Provider>;
}
export function RestrictedDraftNav(){
  const state=useContext(Context);
  if(!state?.products.length)return null;
  const count=Object.keys(state.selection).length;
  return <a className="inline-flex min-h-11 items-center gap-2 rounded-md border border-[#ded9cf] bg-white px-3 text-sm font-bold text-[#142941] hover:bg-[#faf4eb]" href="#panier"><ShoppingBag size={17}/>Mon panier{count>0?" · "+count+" réf.":""}</a>;
}
export function RestrictedDraftAdd({productId}:{productId:string}){
  const state=useContext(Context);
  const product=state?.products.find(x=>x.id===productId);
  if(!state||!product)return null;
  const levels=priceChoices(product), base=levels[0];
  if(!base)return null;
  const qty=state.selection[productId]??0;
  if(qty)return <a href="#panier" className="mt-3 inline-flex min-h-10 items-center text-xs font-bold text-[#245b41] underline underline-offset-2">{qty} u. dans le panier · Voir</a>;
  return <button type="button" onClick={()=>state.set(productId,base.qty)} className="mt-3 inline-flex min-h-11 items-center gap-1.5 rounded-md bg-[#142941] px-3 text-xs font-bold text-white" aria-label={"Ajouter "+base.qty+" unités de "+product.name}>
    <Plus size={15}/>Ajouter {base.qty} u.
  </button>;
}
export function RestrictedDraftSummary(){
  const state=useContext(Context);
  const [copied,setCopied]=useState<"ok"|"no"|null>(null);
  if(!state?.products.length)return null;
  const {products,brands,freight,selection}=state;
  async function copyDraft(){
    const cart=guidedCart(products,brands,selection,freight);
    if(!cart.references||cart.invalid||cart.knownMinimumBlocked)return;
    const message=["Sélection officine (brouillon, sans engagement)",...cart.groups.flatMap(g=>["",g.brand.name,...g.lines.map(x=>x.qty+" × "+x.product.name)]), "", "Les prix et conditions sont à confirmer auprès de TR1 PHARMA."].join("\n");
    try{await navigator.clipboard.writeText(message);setCopied("ok");}
    catch{setCopied("no");}
  }
  return <><GuidedOfficineCart products={products} brands={brands} freight={freight} selection={selection} mode="draft" onQuantity={(id,n)=>{state.set(id,n);setCopied(null);}} actionLabel="Copier ma sélection" onAction={copyDraft}/>{copied&&<p role="status" className="rounded-lg border bg-white p-3 text-sm">{copied==="ok"?"Sélection copiée. Rien n’a été envoyé.":"Copie indisponible sur cet appareil."}</p>}</>;
}
