"use client";

import {createContext,useContext,useMemo,useState,type ReactNode} from "react";
import {ArrowRight} from "lucide-react";
import styles from "./officine-boutique.module.css";
import {GuidedOfficineCart} from "./guided-officine-cart";
import {guidedCart,cartLine,type BasketOptions,type CartQuantities,type FreightGroup,type OfficineBrand,type OfficineProduct} from "@/lib/catalogue/officine-cart";

type DraftState={
  products:OfficineProduct[];brands:OfficineBrand[];freight:FreightGroup[];
  selection:CartQuantities;cart:ReturnType<typeof guidedCart>;set:(id:string,n:number)=>void;
  options:BasketOptions;setOrderMode:(brand:string,reorder:boolean)=>void;setMultiple:(changes:CartQuantities)=>void;
};
const Context=createContext<DraftState|null>(null);
const currency=new Intl.NumberFormat("fr-FR",{style:"currency",currency:"EUR"});

export function RestrictedDraftProvider({products,brands,freight=[],initial={},children}:{products:OfficineProduct[];brands:OfficineBrand[];freight?:FreightGroup[];initial?:CartQuantities;children:ReactNode}){
  const [selection,setSelection]=useState<CartQuantities>(initial);
  const [reorderBrands,setReorderBrands]=useState<string[]>([]);
  const byId=useMemo(()=>new Map(products.map(p=>[p.id,p])),[products]);
  const options=useMemo(()=>({reorderBrands}),[reorderBrands]);
  const cart=useMemo(()=>guidedCart(products,brands,selection,freight,options),[products,brands,selection,freight,options]);
  function setMultiple(changes:CartQuantities){
    const checked=Object.entries(changes).filter(([id,n])=>{
      const product=byId.get(id);
      return !!product&&Number.isSafeInteger(n)&&n>=0&&n<=5000&&(n===0||!cartLine(product,n).error);
    });
    if(!checked.length||checked.length!==Object.keys(changes).length)return;
    setSelection(previous=>{
      const next={...previous};
      for(const [id,n] of checked){if(n===0)delete next[id];else next[id]=n;}
      return next;
    });
  }
  function setOrderMode(brand:string,reorder:boolean){
    if(!brands.some(b=>b.slug===brand&&b.implantation))return;
    setReorderBrands(previous=>reorder?[...new Set([...previous,brand])]:previous.filter(slug=>slug!==brand));
  }
  return <Context.Provider value={{products,brands,freight,selection,cart,options,setOrderMode,setMultiple,set:(id,n)=>setMultiple({[id]:n})}}>{children}</Context.Provider>;
}

export function useRestrictedDraft(){
  const state=useContext(Context);
  if(!state)throw new Error("Contexte du panier privé indisponible.");
  return state;
}

export function RestrictedDraftSummary(){
  const {products,brands,freight,selection,cart,set,options,setMultiple,setOrderMode}=useRestrictedDraft();
  const [feedback,setFeedback]=useState<{selection:CartQuantities;options:BasketOptions;status:"ok"|"no";message:string}|null>(null);
  const currentFeedback=feedback?.selection===selection&&feedback.options===options?feedback:null;
  async function copyDraft(){
    if(!cart.references||cart.invalid||cart.knownMinimumBlocked)return;
    const message=["Sélection officine (brouillon, sans engagement)",...cart.groups.flatMap(g=>["",g.brand.name+(g.mode==="implantation"?" · implantation":g.mode==="reassort"?" · réassort":""),...g.lines.map(x=>x.qty+" × "+x.product.name+(x.free?" + "+x.free+" offerte(s)":""))]), "", "Les prix et conditions sont à confirmer auprès de TR1 PHARMA."].join("\n");
    try{await navigator.clipboard.writeText(message);setFeedback({selection,options,status:"ok",message});}
    catch{setFeedback({selection,options,status:"no",message});}
  }
  return <>
    <GuidedOfficineCart products={products} brands={brands} freight={freight} selection={selection} mode="draft" onQuantity={set} basketOptions={options} onOrderMode={setOrderMode} onBatch={setMultiple}/>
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
