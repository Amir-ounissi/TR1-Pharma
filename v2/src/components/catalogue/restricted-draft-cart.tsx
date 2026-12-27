"use client";

import {createContext,useActionState,useContext,useEffect,useMemo,useRef,useState,type ReactNode} from "react";
import {ArrowRight,Copy} from "lucide-react";
import styles from "./officine-boutique.module.css";
import type {SalesOrderAction,SalesPharmacy} from "@/lib/catalogue/sales-order";
import {useSalesCheckout,SalesCheckout,SalesReceipt} from "./sales-checkout";
import {GuidedOfficineCart} from "./guided-officine-cart";
import {guidedCart,cartLine,type BasketOptions,type CartQuantities,type FreightGroup,type OfficineBrand,type OfficineProduct} from "@/lib/catalogue/officine-cart";
import {maxRestrictedReferences,readRestrictedDraft,type RestrictedDraft} from "@/lib/catalogue/restricted-draft-storage";
import {restrictedRequestSnapshot,restrictedRequestText,type RestrictedRequestAction,type RestrictedRequestState} from "@/lib/catalogue/restricted-request";

type DraftState={
  products:OfficineProduct[];brands:OfficineBrand[];freight:FreightGroup[];
  selection:CartQuantities;cart:ReturnType<typeof guidedCart>;set:(id:string,n:number)=>void;
  options:BasketOptions;setOrderMode:(brand:string,reorder:boolean)=>void;setMultiple:(changes:CartQuantities)=>void;
  salesAction?:SalesOrderAction;salesPharmacies:SalesPharmacy[];checkout:ReturnType<typeof useSalesCheckout>;
  requestAction?:RestrictedRequestAction;savedOnDevice:boolean;selectionLimit:boolean;
};
const Context=createContext<DraftState|null>(null);
const currency=new Intl.NumberFormat("fr-FR",{style:"currency",currency:"EUR"});
const fallback:RestrictedRequestAction=async()=>({error:"Transmission indisponible. Vous pouvez copier votre sélection."});

export function RestrictedDraftProvider({products,brands,freight=[],initial={},storageKey,expiresAt,requestAction,salesAction,salesPharmacies=[],children}:{
  products:OfficineProduct[];brands:OfficineBrand[];freight?:FreightGroup[];initial?:CartQuantities;children:ReactNode;
  storageKey?:string;expiresAt?:string;requestAction?:RestrictedRequestAction;salesAction?:SalesOrderAction;salesPharmacies?:SalesPharmacy[];
}){
  const [selection,setSelection]=useState<CartQuantities>(initial);
  const [reorderBrands,setReorderBrands]=useState<string[]>([]);
  const [storageReady,setStorageReady]=useState(false);
  const [savedOnDevice,setSavedOnDevice]=useState(false);
  const [selectionLimit,setSelectionLimit]=useState(false);
  const checkout=useSalesCheckout(salesAction,()=>{
    setSelection({});setReorderBrands([]);setSelectionLimit(false);setSavedOnDevice(false);
    if(storageKey)try{localStorage.removeItem(storageKey);}catch{/* Browser storage is optional. */}
  });
  const byId=useMemo(()=>new Map(products.map(p=>[p.id,p])),[products]);
  const options=useMemo(()=>({reorderBrands}),[reorderBrands]);
  const cart=useMemo(()=>guidedCart(products,brands,selection,freight,options),[products,brands,selection,freight,options]);
  useEffect(()=>{
    if(!storageKey||!expiresAt)return;
    let active=true;
    queueMicrotask(()=>{
      if(!active)return;
      try{
        const draft=readRestrictedDraft(localStorage.getItem(storageKey),products,brands,expiresAt);
        if(draft){setSelection(draft.selection);setReorderBrands(draft.reorderBrands);}
        setStorageReady(true);
      }catch{setStorageReady(false);}
    });
    return ()=>{active=false;};
  },[storageKey,expiresAt,products,brands]);
  useEffect(()=>{
    if(!storageReady||!storageKey||!expiresAt)return;
    let active=true;
    queueMicrotask(()=>{
      if(!active)return;
      try{
        if(Date.parse(expiresAt)<=Date.now()||!Object.keys(selection).length){
          localStorage.removeItem(storageKey);setSavedOnDevice(false);return;
        }
        const data:RestrictedDraft={version:1,expiresAt,selection,reorderBrands};
        localStorage.setItem(storageKey,JSON.stringify(data));setSavedOnDevice(true);
      }catch{setSavedOnDevice(false);}
    });
    return ()=>{active=false;};
  },[storageReady,storageKey,expiresAt,selection,reorderBrands]);
  function setMultiple(changes:CartQuantities){
    if(salesAction&&checkout.locked())return;
    const checked=Object.entries(changes).filter(([id,n])=>{
      const product=byId.get(id);
      return !!product&&Number.isSafeInteger(n)&&n>=0&&n<=5000&&(n===0||!cartLine(product,n).error);
    });
    if(!checked.length||checked.length!==Object.keys(changes).length)return;
    const next={...selection};
    for(const [id,n] of checked){if(n===0)delete next[id];else next[id]=n;}
    if(Object.keys(next).length>maxRestrictedReferences){setSelectionLimit(true);return;}
    if(salesAction&&(checkout.receipt||!Object.keys(next).length))checkout.reset();
    setSelectionLimit(false);setSelection(next);
  }
  function setOrderMode(brand:string,reorder:boolean){
    if(salesAction&&checkout.locked())return;
    if(!brands.some(b=>b.slug===brand&&b.implantation))return;
    setReorderBrands(previous=>reorder?[...new Set([...previous,brand])]:previous.filter(slug=>slug!==brand));
  }
  return <Context.Provider value={{products,brands,freight,selection,cart,options,setOrderMode,setMultiple,set:(id,n)=>setMultiple({[id]:n}),requestAction,salesAction,salesPharmacies,checkout,savedOnDevice,selectionLimit}}>{children}</Context.Provider>;
}

export function useRestrictedDraft(){
  const state=useContext(Context);
  if(!state)throw new Error("Contexte du panier privé indisponible.");
  return state;
}

export function RestrictedDraftSummary({onBrowse}:{onBrowse?:()=>void}={}){
  const {products,brands,freight,selection,cart,set,options,setMultiple,setOrderMode,requestAction,salesAction,salesPharmacies,checkout,savedOnDevice,selectionLimit}=useRestrictedDraft();
  const [feedback,setFeedback]=useState<{selection:CartQuantities;options:BasketOptions;status:"ok"|"no";message:string}|null>(null);
  const [expanded,setExpanded]=useState(false);
  const [state,dispatch,pending]=useActionState<RestrictedRequestState,FormData>(requestAction??fallback,{});
  const [name,setName]=useState(""),[email,setEmail]=useState(""),[note,setNote]=useState("");
  const firstField=useRef<HTMLInputElement>(null);
  const snapshot=useMemo(()=>restrictedRequestSnapshot(cart),[cart]);
  const review=JSON.stringify(snapshot);
  const sent=Boolean(state.code&&state.review===review);
  const blocked=!cart.references||cart.invalid||cart.knownMinimumBlocked;
  const currentFeedback=feedback?.selection===selection&&feedback.options===options?feedback:null;
  useEffect(()=>{if(expanded)firstField.current?.focus();},[expanded]);
  async function copyDraft(){
    if(blocked)return;
    const message=restrictedRequestText(snapshot);
    try{await navigator.clipboard.writeText(message);setFeedback({selection,options,status:"ok",message});}
    catch{setFeedback({selection,options,status:"no",message});}
  }
  if(salesAction&&checkout.receipt)return <SalesReceipt receipt={checkout.receipt} onNew={()=>{checkout.reset();onBrowse?.();}}/>;
  return <>
    <GuidedOfficineCart products={products} brands={brands} freight={freight} selection={selection} mode="draft" onQuantity={set} basketOptions={options} onOrderMode={setOrderMode} onBatch={setMultiple} onBrowse={onBrowse} sales={!!salesAction} requestAvailable={!!requestAction||!!salesAction}/>
    {savedOnDevice&&<p className="mt-2 text-xs text-[#526474]">Panier conservé dans ce navigateur pour ce lien.</p>}
    {selectionLimit&&<p role="alert" className={styles.orderHint}>Limite de 100 références par demande. Retirez une ligne avant d’en ajouter une autre.</p>}
    {salesAction?<SalesCheckout checkout={checkout} pharmacies={salesPharmacies} snapshot={snapshot}
      selection={selection} reorderBrands={options.reorderBrands??[]} blocked={blocked}/>:
    <div className={styles.reviewFooter}>
      {requestAction&&expanded&&!sent&&<form id="restricted-request-form" action={dispatch} className={styles.requestForm}>
        <h3>Transmettre votre demande</h3>
        <p>Sans engagement ni paiement. TR1 PHARMA vérifie les conditions et le port avant toute confirmation. Rien n’est envoyé aux marques.</p>
        <div className={styles.requestFields}>
          <label>Prénom et nom<input ref={firstField} name="name" autoComplete="name" value={name} onChange={e=>setName(e.target.value)} minLength={2} maxLength={120} required disabled={pending}/></label>
          <label>E-mail professionnel<input name="email" type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} maxLength={254} required disabled={pending}/></label>
        </div>
        <label>Précision (facultative)<textarea name="note" rows={2} value={note} onChange={e=>setNote(e.target.value)} maxLength={600} disabled={pending}/></label>
        <label hidden>Site web<input name="website" tabIndex={-1} autoComplete="off"/></label>
        <input type="hidden" name="basket" value={JSON.stringify({items:Object.entries(selection).map(([id,quantity])=>({id,quantity})),reorderBrands:options.reorderBrands??[]})}/>
        <input type="hidden" name="review" value={review}/>
        {state.error&&<p role="alert" className={styles.orderHint}>{state.error}</p>}
      </form>}
      {sent&&<p role="status" className={styles.copySuccess}>Demande reçue par TR1 PHARMA. Référence <strong>{state.code}</strong>. Ce n’est pas une commande ferme.</p>}
      <div className={styles.reviewAction}>
        <div><small>Achats hors port</small><strong>{currency.format(cart.amount/100)} HT</strong></div>
        {requestAction&&!sent&&(expanded?
          <button type="submit" form="restricted-request-form" className={styles.darkButton} disabled={blocked||pending}>{pending?"Transmission…":"Confirmer la demande"} <ArrowRight size={16} aria-hidden="true"/></button>:
          <button type="button" className={styles.darkButton} onClick={()=>setExpanded(true)} disabled={blocked}>Transmettre ma demande <ArrowRight size={16} aria-hidden="true"/></button>)}
        {!requestAction&&<button type="button" className={styles.darkButton} onClick={copyDraft} disabled={blocked}>Copier ma sélection <ArrowRight size={16} aria-hidden="true"/></button>}
      </div>
      {requestAction&&<div className={styles.requestLinks}>
        <button type="button" onClick={copyDraft} disabled={blocked||pending}><Copy size={13} aria-hidden="true"/> Copier le récapitulatif</button>
        {expanded&&!sent&&<button type="button" onClick={()=>setExpanded(false)} disabled={pending}>Retour au panier</button>}
      </div>}
      {(cart.invalid||cart.knownMinimumBlocked)&&<p className={styles.orderHint}>Ajustez les quantités et les minimums de commande.</p>}
      {currentFeedback?.status==="ok"&&<p role="status" className={styles.copySuccess}>Récapitulatif copié, avec les montants HT et le port. Cette copie n’envoie rien.</p>}
      {currentFeedback?.status==="no"&&<label className="mt-2 block text-sm">Copie automatique indisponible. Sélectionnez le texte et copiez-le.
        <textarea className="mt-2 block w-full rounded-md border p-2" rows={3} readOnly value={currentFeedback.message} onFocus={e=>e.currentTarget.select()}/>
      </label>}
    </div>}
  </>;
}
