"use client";

import {ArrowRight,CircleAlert} from "lucide-react";
import type {CartBlocker} from "@/lib/catalogue/officine-cart";
import styles from "./officine-boutique.module.css";

const currency=new Intl.NumberFormat("fr-FR",{style:"currency",currency:"EUR"});
export const checkoutGuidanceId="officine-cart-ajustements";
export const cartMinimumId=(slug:string)=>"officine-cart-minimum-"+slug;
export const cartLineId=(id:string)=>"officine-cart-ligne-"+id;
export const missingMinimum=({unitsLeft,valueLeft}:{unitsLeft:number;valueLeft:number})=>[
  unitsLeft>0?unitsLeft+" unité"+(unitsLeft===1?" facturée":"s facturées"):null,
  valueLeft>0?currency.format(valueLeft/100)+" HT":null,
].filter(Boolean).join(" et ");

export function goToCartTarget(id:string,editQuantity=false){
  const target=document.getElementById(id);
  if(!target)return;
  const field=editQuantity?target.querySelector<HTMLInputElement>("input[inputmode='numeric']"):null;
  target.scrollIntoView({block:"start"});
  (field??target).focus({preventScroll:true});
}

export function CartCheckoutGuidance({blockers}:{blockers:CartBlocker[]}){
  if(!blockers.length)return null;
  return <section className={styles.checkoutGuidance+" "+styles.cartCorrectionTarget} tabIndex={-1}
    id={checkoutGuidanceId} aria-labelledby={checkoutGuidanceId+"-titre"}>
    <h3 id={checkoutGuidanceId+"-titre"}><CircleAlert size={18} aria-hidden="true"/> À corriger avant de continuer</h3>
    <ul>
      {blockers.map(b=><li key={b.kind==="quantity"?"ligne-"+b.productId:"marque-"+b.brandSlug}>
        <div>
          <strong>{b.kind==="quantity"?b.productName:b.brandName}</strong>
          <p>{b.kind==="quantity"?b.brandName+" · Quantité hors barème. "+b.rule:"Minimum non atteint : "+missingMinimum(b)+" à ajouter."}</p>
        </div>
        <button type="button" className={styles.cartCorrectionButton}
          aria-label={b.kind==="minimum"?"Voir le minimum de "+b.brandName:(b.editable?"Modifier la quantité de ":"Voir la référence ")+b.productName}
          onClick={()=>b.kind==="minimum"?goToCartTarget(cartMinimumId(b.brandSlug)):goToCartTarget(cartLineId(b.productId),b.editable)}>
          {b.kind==="minimum"?"Voir le minimum":b.editable?"Modifier la quantité":"Voir la référence"} <ArrowRight size={14} aria-hidden="true"/>
        </button>
      </li>)}
    </ul>
  </section>;
}
