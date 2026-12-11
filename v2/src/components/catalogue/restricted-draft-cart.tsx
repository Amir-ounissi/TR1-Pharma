"use client";

import {createContext,useContext,useMemo,useState,type ReactNode} from "react";
import {GuidedOfficineCart} from "./guided-officine-cart";
import {guidedCart,cartLine,type CartQuantities,type FreightGroup,type OfficineBrand,type OfficineProduct} from "@/lib/catalogue/officine-cart";

type DraftState={
  products:OfficineProduct[];brands:OfficineBrand[];freight:FreightGroup[];
  selection:CartQuantities;cart:ReturnType<typeof guidedCart>;set:(id:string,n:number)=>void;
};
const Context=createContext<DraftState|null>(null);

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
    <GuidedOfficineCart products={products} brands={brands} freight={freight} selection={selection} mode="draft" onQuantity={set} actionLabel="Copier ma sélection" onAction={copyDraft}/>
    {currentFeedback?.status==="ok"&&<p role="status" className="mt-3 rounded-lg bg-[#e7f2e9] p-3 text-sm text-[#245b41]">Sélection copiée : vous pouvez la transmettre à votre contact TR1 PHARMA. Rien n’a été envoyé automatiquement.</p>}
    {currentFeedback?.status==="no"&&<label className="mt-3 block rounded-lg border bg-white p-3 text-sm">Copie automatique indisponible. Sélectionnez le texte ci-dessous et copiez-le.
      <textarea className="mt-2 block w-full rounded-md border p-2" rows={6} readOnly value={currentFeedback.message} onFocus={e=>e.currentTarget.select()}/>
    </label>}
  </>;
}
