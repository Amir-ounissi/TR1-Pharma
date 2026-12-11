"use client";

import {createContext,useContext,useMemo,useState,type ReactNode} from "react";
import {ArrowRight} from "lucide-react";
import styles from "./officine-boutique.module.css";
import {GuidedOfficineCart} from "./guided-officine-cart";
import {guidedCart,cartLine,type CartQuantities,type FreightGroup,type OfficineBrand,type OfficineProduct} from "@/lib/catalogue/officine-cart";

type DraftState={
  products:OfficineProduct[];brands:OfficineBrand[];freight:FreightGroup[];
  selection:CartQuantities;cart:ReturnType<typeof guidedCart>;set:(id:string,n:number)=>void;
};
const Context=createContext<DraftState|null>(null);
const currency=new Intl.NumberFormat("fr-FR",{style:"currency",currency:"EUR"});

export function RestrictedDraftProvider({products,brands,freight=[],initial={},children}:{products:OfficineProduct[];brands:OfficineBrand[];freight?:FreightGroup[];initial?:CartQuantities;children:ReactNode}){
  const [selection,setSelection]=useState<CartQuantities>(initial);
  const byId=useMemo(()=>new Map(products.map(p=>[p.id,p])),[products]);
  const cart=useMemo(()=>guidedCart(products,brands,selection,freight),[products,brands,selection,freight]);
  function set(id:string,n:number){
    const product=byId.get(id);
    if(!product||!Number.isSafeInteger(n)||n<0||n>5000||(n>0&&cartLine(product,n).error))return;
    setSelection(previous=>{
      const next={...previous};
      if(n===0)delete next[id];else next[id]=n;
      return next;
    });
  }
  return <Context.Provider value={{products,brands,freight,selection,cart,set}}>{children}</Context.Provider>;
}

export function useRestrictedDraft(){
  const state=useContext(Context);
  if(!state)throw new Error("Contexte du panier privé indisponible.");
  return state;
}

export function RestrictedDraftSummary(){
  const {products,brands,freight,selection,cart,set}=useRestrictedDraft();
  const [feedback,setFeedback]=useState<{selection:CartQuantities;status:"ok"|"no";message:string}|null>(null);
  const currentFeedback=feedback?.selection===selection?feedback:null;
  async function copyDraft(){
    if(!cart.references||cart.invalid||cart.knownMinimumBlocked)return;
    const message=["Sélection officine (brouillon, sans engagement)",...cart.groups.flatMap(g=>["",g.brand.name,...g.lines.map(x=>x.qty+" × "+x.product.name)]), "", "Les prix et conditions sont à confirmer auprès de TR1 PHARMA."].join("\n");
    try{await navigator.clipboard.writeText(message);setFeedback({selection,status:"ok",message});}
    catch{setFeedback({selection,status:"no",message});}
  }
  return <>
    <GuidedOfficineCart products={products} brands={brands} freight={freight} selection={selection} mode="draft" onQuantity={set}/>
    <div className={styles.reviewFooter}>
      <div className={styles.reviewAction}>
        <div><small>Achats hors port</small><strong>{currency.format(cart.amount/100)} HT</strong></div>
        <button type="button" className={styles.darkButton} onClick={copyDraft} disabled={!cart.references||cart.invalid||cart.knownMinimumBlocked}>Copier ma sélection <ArrowRight size={16} aria-hidden="true"/></button>
      </div>
      {(cart.invalid||cart.knownMinimumBlocked)&&<p className={styles.orderHint}>Ajustez les quantités et les minimums de commande avant de copier.</p>}
      {currentFeedback?.status==="ok"&&<p role="status" className={styles.copySuccess}>Sélection copiée. Vous pouvez la transmettre à TR1 PHARMA. Rien n’a été envoyé automatiquement.</p>}
      {currentFeedback?.status==="no"&&<label className="mt-2 block text-sm">Copie automatique indisponible. Sélectionnez le texte et copiez-le.
        <textarea className="mt-2 block w-full rounded-md border p-2" rows={3} readOnly value={currentFeedback.message} onFocus={e=>e.currentTarget.select()}/>
      </label>}
    </div>
  </>;
}
