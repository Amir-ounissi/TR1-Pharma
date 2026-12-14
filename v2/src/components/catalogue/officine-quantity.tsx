"use client";

import {useId,useState} from "react";
import {Check,Minus,Plus} from "lucide-react";
import {cartLine,giftPriceComparison,neighbourQuantity,priceChoices,quantityCorrection,tierUnitPrices,type OfficineProduct} from "@/lib/catalogue/officine-cart";
import styles from "./officine-boutique.module.css";

const eur=new Intl.NumberFormat("fr-FR",{style:"currency",currency:"EUR"});
const money=(cents:number)=>eur.format(cents/100);
const count=(n:number,singular:string,plural=singular+"s")=>n+" "+(n===1?singular:plural);
const percent=new Intl.NumberFormat("fr-FR",{maximumFractionDigits:2});

export function TierUnitPrices({product,tier}:{product:OfficineProduct;tier:ReturnType<typeof priceChoices>[number]}){
  const {catalogue,billed,discount,effectiveWithGifts}=tierUnitPrices(product,tier);
  return <span className={styles.tierPrices} data-tier-unit-prices>
    {catalogue!==null&&<span className={styles.tierPriceRow}><span>Catalogue avant remise</span>
      {discount>0?<s>{money(catalogue)} HT</s>:<span>{money(catalogue)} HT</span>}</span>}
    <span className={styles.tierPriceRow}><span>Facturé au palier {discount>0&&<small>−{percent.format(discount/100)} %</small>}</span>
      <strong>{money(billed)} HT</strong></span>
    {effectiveWithGifts!==null&&<span className={styles.tierPriceRow+" "+styles.tierEffective}><span>Par unité livrée, offertes incluses</span>
      <strong>{money(effectiveWithGifts)} HT</strong></span>}
  </span>;
}

export function OfficineQuantity({product,currentQty,onCommit,variant="card",onTiers,implantationGift}:{
  product:OfficineProduct;currentQty:number;onCommit:(qty:number)=>void|"limit"|"invalid";variant?:"card"|"detail"|"cart";onTiers?:()=>void;
  implantationGift?:{minimum:number;free:number};
}){
  const [draft,setDraft]=useState<{base:number;value:string}|null>(null);
  const [submitted,setSubmitted]=useState<{before:number;qty:number;issue:void|"limit"|"invalid"}|null>(null);
  const inputId=useId(),hintId=useId(),errorId=useId();
  const levels=priceChoices(product),first=levels[0];
  if(!first)return null;
  const pack=product.brand_slug==="vog-protect"&&product.qty_step>1&&first.qty%product.qty_step===0?product.qty_step:1;
  const initial=currentQty||first.qty;
  const raw=draft?.base===currentQty?draft.value:String(initial/pack);
  const qty=/^\d{1,4}$/.test(raw)?Number(raw)*pack:0;
  const line=cartLine(product,qty,implantationGift&&qty>=implantationGift.minimum?implantationGift.free:0);
  const gift=giftPriceComparison(line);
  const valid=qty>0&&!line.error;
  const dirty=raw!==String(initial/pack);
  const inCart=currentQty>0&&valid&&qty===currentQty;
  const baseForStep=valid?qty:Math.max(first.qty,Number.isSafeInteger(qty)&&qty>0&&qty<=5000?qty:initial);
  const lower=baseForStep===first.qty?first.qty:Math.max(first.qty,neighbourQuantity(product,baseForStep,-1));
  const higher=neighbourQuantity(product,baseForStep,1);
  const shown=valid?line:cartLine(product,initial);
  const showError=!valid&&raw!==""&&(dirty||currentQty>0);
  const cartMode=variant==="cart";
  const rule=pack>1?(valid?count(qty/pack,"colis","colis")+" · "+count(qty,"unité"):count(pack,"unité")+" par colis")
    :product.exact?"Quantités par palier":product.qty_step>1?"Min. "+first.qty+" · par "+product.qty_step:first.qty>1?"Minimum "+count(first.qty,"unité"):"À l’unité";
  const confirmed=inCart&&submitted?.qty===currentQty&&!submitted.issue?submitted:null;
  const freshAdd=confirmed?.before===0;
  const issue=submitted?.before===currentQty&&submitted.qty===qty&&!inCart?submitted.issue:undefined;
  const packedCount=(n:number)=>count(n/pack,"colis","colis");
  const quantityLabel=pack>1?packedCount(qty):String(qty);
  const addedLabel=quantityLabel+(pack>1?(qty===pack?" ajouté":" ajoutés"):(qty===1?" ajoutée":" ajoutées"));
  const inCartLabel=cartMode?"Au panier":freshAdd?addedLabel:quantityLabel+" au panier";
  const action=inCart?inCartLabel:currentQty===0?(valid?"Ajouter "+quantityLabel:"Ajouter"):"Valider";
  const summary=shown.unit!==null?money(shown.unit):null;
  const addLabel=(currentQty>0?"Mettre à jour à ":"Ajouter ")+count(qty,"unité")+" de "+product.name;
  const status=issue==="limit"?"Panier limité à 100 références. Retirez une ligne avant d’en ajouter une autre."
    :issue==="invalid"?"La quantité n’a pas été enregistrée. Vérifiez le conditionnement."
    :confirmed?(freshAdd?count(qty,"unité ajoutée","unités ajoutées")+" au panier pour "+product.name:"Quantité mise à jour : "+count(qty,"unité")+" au panier pour "+product.name):"";
  function changeValue(value:string){setSubmitted(null);setDraft({base:currentQty,value});}
  function change(n:number){changeValue(String(n/pack));}
  return <form className={styles.quantityPanel+(cartMode?" "+styles.quantityCart:variant==="detail"?" "+styles.quantityDetail:"")}
    onSubmit={e=>{e.preventDefault();if(valid&&qty!==currentQty)setSubmitted({before:currentQty,qty,issue:onCommit(qty)});}}>
    {!cartMode&&summary&&<p className={styles.price} aria-live="polite">{summary} <small>HT / unité{variant==="detail"?" facturée":""}</small></p>}
    <div className={styles.quantityMeta}>
      <label htmlFor={inputId}>{pack>1?"Colis":"Quantité"}</label>
      <span id={hintId}>{rule}</span>
    </div>
    <div className={styles.quantityAction}>
      <div className={styles.quantityInput} role="group" aria-label={"Sélecteur de quantité de "+product.name}>
        <button type="button" disabled={valid&&lower===qty} aria-label={"Diminuer la quantité de "+product.name} onClick={()=>change(lower)}><Minus size={14} aria-hidden="true"/></button>
        <input id={inputId} type="text" inputMode="numeric" pattern="[0-9]*" maxLength={4} value={raw}
          aria-label={(pack>1?"Nombre de colis : ":"Quantité : ")+product.name}
          aria-describedby={hintId+(showError?" "+errorId:"")} aria-invalid={showError||undefined}
          onChange={e=>{const value=e.currentTarget.value;if(/^\d{0,4}$/.test(value))changeValue(value);}}
          onKeyDown={e=>{if(e.key==="ArrowUp"){e.preventDefault();change(higher);}if(e.key==="ArrowDown"){e.preventDefault();change(lower);}}}/>
        <button type="button" disabled={valid&&higher===qty} aria-label={"Augmenter la quantité de "+product.name} onClick={()=>change(higher)}><Plus size={14} aria-hidden="true"/></button>
      </div>
      <button type="submit" className={styles.quantitySubmit} disabled={!valid} aria-disabled={inCart||undefined} data-in-cart={inCart}
        aria-label={inCart?count(currentQty,"unité")+" au panier pour "+product.name:valid?addLabel:action}>
        {inCart&&<Check size={14} aria-hidden="true"/>}{action}
      </button>
    </div>
    <p className={issue?styles.quantityError:"sr-only"} role="status" aria-atomic="true" data-cart-feedback>{status}</p>
    {showError&&<p id={errorId} className={styles.quantityError} role="status">
      {quantityCorrection(product,levels)}
      {dirty&&cartMode&&!cartLine(product,currentQty).error&&" Le panier conserve "+count(currentQty,"unité")+" tant que la quantité n’est pas validée."}
    </p>}
    {valid&&(gift||cartMode||qty>1)&&<div aria-live="polite">
      {gift?<div className={styles.giftComparison} data-gift-comparison>
        <p className={styles.giftCount}>{qty} facturée{qty>1?"s":""} + {count(line.free,"offerte")}</p>
        <p className={styles.giftBaseline}><span>{gift.delivered} u. si toutes facturées</span> <s>{money(gift.withoutGifts)} HT</s></p>
        <p className={styles.giftTotal}><strong>{money(line.cost)} HT</strong> <span>facturés</span></p>
        <p className={styles.giftUnit}>{money(gift.effective)} HT par unité livrée</p>
      </div>:<p className={styles.quantityTotal}>{money(line.cost)} HT la ligne</p>}
    </div>}
    {onTiers&&levels.length>1&&<button type="button" className={styles.quantityTierLink} onClick={onTiers}>Voir tous les paliers</button>}
    {variant==="detail"&&levels.length>1&&<div className={styles.tierList}>
      <p>Choisir un palier <small>Prix par unité, hors port</small></p>
      {levels.map(level=><button type="button" key={level.qty} aria-pressed={valid&&qty===level.qty} onClick={()=>change(level.qty)}>
        <span><strong>{count(level.qty,"unité")}</strong>{level.free>0&&" + "+count(level.free,"offerte")}</span>
        <TierUnitPrices product={product} tier={level}/>
      </button>)}
    </div>}
  </form>;
}
