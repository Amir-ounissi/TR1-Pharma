"use client";

import {useState} from "react";
import {ArrowDown, ArrowRight, BadgePercent, Check, ChevronDown, Minus, Plus, ShoppingBag, Target, Trash2, TrendingUp, Truck} from "lucide-react";
import {OfficineQuantity,TierUnitPrices} from "./officine-quantity";
import {CartCheckoutGuidance,cartLineId,cartMinimumId,goToCartTarget,missingMinimum} from "./cart-checkout-guidance";
import styles from "./officine-boutique.module.css";
import {cartCheckoutBlockers, guidedCart, neighbourQuantity, previewImplantationGift, type BasketOptions, type CartQuantities, type FreightGroup, type OfficineBrand, type OfficineProduct} from "@/lib/catalogue/officine-cart";

const eur=new Intl.NumberFormat("fr-FR",{style:"currency",currency:"EUR"});
const num=new Intl.NumberFormat("fr-FR",{maximumFractionDigits:2});
const percent=new Intl.NumberFormat("fr-FR",{maximumFractionDigits:1,signDisplay:"exceptZero"});
const money=(cents:number)=>eur.format(cents/100);
const micro="text-[11px] font-bold uppercase tracking-[.15em] text-[#815128]";
const surface="rounded-2xl border border-[#e2dbd0] bg-white";
const action="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-[#142941] px-4 py-2 text-sm font-bold text-white hover:bg-[#243f60] disabled:opacity-40";
const nextAction="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-[#db792f] px-4 py-2 text-sm font-bold text-[#132439] hover:bg-[#f08c44]";
const icon="grid size-10 shrink-0 place-items-center rounded-lg border border-[#ded9cf] bg-white text-[#142941] hover:bg-[#faf4eb]";

function Meter({value,max,label,success=false}:{value:number;max:number;label:string;success?:boolean}) {
  const part=max<=0?100:Math.max(0,Math.min(100,100*value/max));
  return <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(part)} className="h-1.5 overflow-hidden rounded-full bg-[#ece7dd]">
    <div style={{width:part+"%"}} className={"h-full rounded-full motion-safe:transition-[width] motion-safe:duration-300 "+(success?"bg-[#2f7554]":"bg-[#cb7134]")}/>
  </div>;
}
function CartThumbnail({image,brand}:{image?:string|null;brand:string}) {
  const [unavailable,setUnavailable]=useState(false);
  return <div className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-lg bg-[#f3eee6]" aria-hidden="true">
    {image&&!unavailable?
      /* eslint-disable-next-line @next/next/no-img-element */
      <img src={image} alt="" width={48} height={48} className="size-full object-contain p-0.5" loading="lazy" referrerPolicy="no-referrer" onError={()=>setUnavailable(true)}/>
      :<span className="text-xs font-bold text-[#865b37]">{brand.slice(0,2).toLocaleUpperCase("fr")}</span>}
  </div>;
}
function CheckPill({children}:{children:React.ReactNode}) {
  return <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#e7f2e9] px-2.5 py-1 text-[11px] font-bold text-[#245b41]"><Check size={13} aria-hidden="true"/>{children}</span>;
}
type TierSuggestion=NonNullable<ReturnType<typeof guidedCart>["groups"][number]["suggestion"]>;

function NextTier({offer,brandName,onApply}:{offer:TierSuggestion;brandName:string;onApply:()=>void}) {
  const {comparison,moreMargin}=offer;
  const relative=comparison?.relativeGain;
  const hasRelative=relative!=null&&relative>=0.05;
  const basketScope=comparison?.scope==="product"?"Sur cette référence":"Sur le panier "+brandName;
  const hasGain=comparison!==null&&moreMargin!==null;
  const costLabel=offer.addedCost<0?"Économie à l’achat":offer.addedCost===0?"Budget inchangé":"Achat en plus";
  const deltaQuantity=offer.target-offer.unitDelta;
  return <section aria-label="Gain au prochain palier" className="mt-4 overflow-hidden rounded-xl border border-[#d9e3dd] bg-white">
    <div className="border-b border-[#e6e9e4] bg-[#f7f8f5] p-3.5 sm:px-5 sm:py-4">
      <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[.15em] text-[#426552]"><TrendingUp size={15} aria-hidden="true"/> Prochain palier</p>
      <p className="mt-1 text-[15px] font-bold text-[#142941] sm:text-base">Passez de {deltaQuantity} à {offer.target} unités de {offer.name}</p>
      {offer.free>0&&<p className="mt-1 text-xs font-semibold text-[#245b41]">{offer.free} unité{offer.free>1?"s":""} offerte{offer.free>1?"s":""} au nouveau palier</p>}
    </div>

    <div className="p-3 sm:p-5">
      <dl aria-live="polite" className="grid grid-cols-2 gap-2 sm:gap-3">
        <div className="min-w-0 rounded-lg border border-[#e4ded2] bg-[#f8f5ef] px-2.5 py-3 sm:px-4">
          <dt className="text-[11px] leading-4 font-bold text-[#51453a] sm:text-xs">{costLabel}</dt>
          <dd className="mt-1 text-[clamp(1.2rem,4.9vw,1.8rem)] leading-tight font-extrabold tracking-tight [overflow-wrap:anywhere] text-[#142941]">{offer.addedCost>0?"+":""}{money(Math.abs(offer.addedCost))} <span className="text-[10px] font-semibold tracking-normal text-[#515d6b]">HT</span></dd>
        </div>
        <div className="min-w-0 rounded-lg border border-[#c7e4d3] bg-[#e7f5eb] px-2.5 py-3 sm:px-4">
          <dt className="text-[11px] leading-4 font-bold text-[#225338] sm:text-xs">Coût HT par unité livrée</dt>
          <dd className="mt-1 text-[clamp(1.2rem,4.9vw,1.8rem)] leading-tight font-extrabold tracking-tight [overflow-wrap:anywhere] text-[#123f29]">
            {money(offer.nextEffective)}<span className="ml-1 text-[10px] font-semibold tracking-normal text-[#515d6b]">HT</span>
          </dd>
        </div>
      </dl>
      {offer.unitPriceSavings>0&&<p className="mt-2 text-xs leading-5 text-[#225338]"><strong>{money(offer.unitPriceSavings)} HT de baisse de prix</strong> sur le nouveau volume, par rapport au tarif unitaire actuel.</p>}
      {offer.extraFree>0&&<p className="mt-1 text-xs font-semibold text-[#225338]">{offer.extraFree} unité{offer.extraFree>1?"s":""} offerte{offer.extraFree>1?"s":""} de plus par rapport au panier actuel.</p>}
      {hasGain ? <p className="mt-2 text-xs leading-5 text-[#455660]">
        <strong>Marge brute totale estimée : +{money(moreMargin)}</strong>{hasRelative&&<> ({percent.format(relative)} %)</>} avec le nouveau volume. {basketScope}, si tout est vendu au prix conseillé, hors frais.
      </p> : <p className="mt-2 text-xs leading-5 text-[#455660]">Marge non estimée : prix de vente conseillé ou TVA à confirmer.</p>}
      <button type="button" className={"mt-3 w-full sm:w-auto "+nextAction} aria-label={"Ajouter "+offer.unitDelta+" unités de "+offer.name} onClick={onApply}><Plus size={16} aria-hidden="true"/>Ajouter {offer.unitDelta} unité{offer.unitDelta>1?"s":""}</button>

      <details className="group mt-3 border-t border-[#e9ede9] pt-1.5">
        <summary className="flex min-h-9 cursor-pointer list-none items-center gap-1.5 text-xs font-bold text-[#254a72]"><ChevronDown size={15} className="group-open:rotate-180" aria-hidden="true"/>Voir le détail du calcul</summary>
        <dl className="space-y-2 pb-1 text-xs leading-5 text-[#455660]">
          <div className="flex flex-wrap justify-between gap-x-2"><dt>Coût HT par unité livrée</dt><dd className="font-bold tabular-nums text-[#142941]">{money(offer.currentEffective)} → {money(offer.nextEffective)}</dd></div>
          {comparison&&<>
            <div className="flex flex-wrap justify-between gap-x-2"><dt>{basketScope} : marge brute</dt><dd className="font-bold tabular-nums text-[#142941]">{money(comparison.current)} → {money(comparison.projected)}</dd></div>
            <div className="flex flex-wrap justify-between gap-x-2"><dt>Marge en % du prix de vente HT</dt><dd className="font-bold tabular-nums text-[#142941]">{num.format(comparison.currentRate)} % → {num.format(comparison.projectedRate)} %</dd></div>
          </>}
        </dl>
      </details>
    </div>
  </section>;
}
type GroupRow=ReturnType<typeof guidedCart>["groups"][number];

function ImplantationTier({group,onApply}:{group:GroupRow;onApply?:()=>void}){
  const deal=group.implantation, rule=group.brand.implantation;
  if(!deal||!rule||group.invalid)return null;
  const reached=deal.achieved;
  return <section aria-label="Offre d’implantation" className="mt-4 rounded-xl border border-[#d1e4d8] bg-[#f7faf6] p-3 sm:p-4">
    <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[.13em] text-[#426552]"><TrendingUp size={16}/> Palier d’implantation</p>
    <p className="mt-1 font-bold">{reached?deal.gift+" unités offertes, appliquées":"12 unités par référence : "+deal.gift+" offertes"}</p>
    <p className="mt-1 text-xs leading-5 text-[#455660]">{reached?"Une unité offerte par référence. Les unités offertes ne sont pas facturées.":"Une unité offerte par référence, sur les 6 références. Il manque "+deal.missing+" unité"+(deal.missing>1?"s":"")+" pour compléter l’implantation."}</p>
    {!reached&&<dl className="mt-3 grid grid-cols-2 gap-2">
      <div className="rounded-lg border border-[#e4ded2] bg-[#f8f5ef] p-2.5"><dt className="text-[11px] font-bold text-[#51453a]">Achat en plus</dt><dd className="mt-1 text-lg font-extrabold">+{money(deal.addedCost)} <small>HT</small></dd></div>
      <div className="rounded-lg border border-[#c7e4d3] bg-[#e7f5eb] p-2.5"><dt className="text-[11px] font-bold text-[#225338]">{deal.giftMargin!==null?"Marge liée aux unités offertes":"Unités offertes"}</dt><dd className="mt-1 text-lg font-extrabold text-[#123f29]">{deal.giftMargin!==null?"+"+money(deal.giftMargin):"+"+deal.gift}</dd></div>
    </dl>}
    {reached&&deal.giftMargin!==null&&<p className="mt-2 text-sm font-bold text-[#225338]">+{money(deal.giftMargin)} de marge brute estimée grâce aux unités offertes.</p>}
    {!reached&&deal.marginDiff!==null&&deal.volumeMargin!==null&&<p className="mt-2 text-xs leading-5 text-[#455660]">Marge brute projetée en plus : <strong>{deal.marginDiff>=0?"+":""}{money(deal.marginDiff)}</strong> au total, dont {money(deal.volumeMargin)} sur les unités payantes supplémentaires.</p>}
    {deal.giftMargin!==null&&<p className="mt-1 text-[11px] leading-5 text-[#455660]">Estimation si tout est vendu au prix conseillé, hors frais.</p>}
    {!reached&&onApply&&<button type="button" className={"mt-3 w-full sm:w-auto "+nextAction} onClick={onApply}><Plus size={16}/>Compléter à 12 unités par référence</button>}
  </section>;
}

export function GuidedOfficineCart({products,brands,selection,onQuantity,freight=[],actionLabel,actionHref,onAction,mode="order",basketOptions,onOrderMode,onBatch,onBrowse,requestAvailable=false}:{
  products:OfficineProduct[];brands:OfficineBrand[];selection:CartQuantities;onQuantity:(id:string,n:number)=>void;
  freight?:FreightGroup[];actionLabel?:string;actionHref?:string;onAction?:()=>void;mode?:"order"|"draft";basketOptions?:BasketOptions;onOrderMode?:(slug:string,reorder:boolean)=>void;onBatch?:(changes:CartQuantities)=>void;onBrowse?:(brandSlug?:string)=>void;requestAvailable?:boolean;
}) {
  const cart=guidedCart(products,brands,selection,freight,basketOptions);
  const isDraft=mode==="draft";
  return <section id="panier" className="scroll-mt-24 text-[#142941]">
    <header className={isDraft?"flex items-end justify-between gap-3 border-b border-[#e4e6e5] px-0.5 pb-3":"rounded-2xl bg-[#142941] p-5 text-white sm:flex sm:items-end sm:justify-between sm:gap-6 sm:p-7"}>
      <div>{!isDraft&&<p className="text-[11px] font-bold uppercase tracking-[.18em] text-[#fac59d]">Espace officine · TR1 PHARMA</p>}
        <h2 className={isDraft?"text-xl font-bold tracking-tight":"mt-1 text-2xl font-bold tracking-tight sm:text-3xl"}>Mon panier</h2>
        {!isDraft&&<p className="mt-2 max-w-xl text-sm leading-6 text-[#e7edf3]">Vérifiez vos achats, les paliers de prix et la livraison par marque.</p>}</div>
      <div className={isDraft?"shrink-0 text-right":"mt-4 shrink-0 sm:mt-0 sm:text-right"}><p className={isDraft?"text-base font-bold":"text-xl font-bold"}>{money(cart.amount)} HT</p><p className={isDraft?"text-[11px] text-[#515d6b]":"text-xs text-[#e7edf3]"}>{cart.references} réf. · {cart.paid} facturées{cart.free?" · "+cart.free+" offertes":""}</p></div>
    </header>
    {isDraft&&<CartCheckoutGuidance blockers={cartCheckoutBlockers(cart)}/>}
    {!cart.references ? <div className={"mt-4 p-6 text-center "+surface}><ShoppingBag size={25} className="mx-auto text-[#8e6e52]" aria-hidden="true"/><p className="mt-2 font-semibold">Votre panier est vide</p><p className="mt-1 text-sm text-[#515d6b]">Ajoutez une référence du catalogue pour voir les conditions qui s’appliquent à votre sélection.</p><a className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-bold underline" href="#produits" onClick={onBrowse?event=>{event.preventDefault();onBrowse();}:undefined}>Explorer les références <ArrowDown size={16}/></a></div>
    : <div className={"mt-3 grid min-w-0 items-start gap-3 "+(isDraft?"md:grid-cols-[minmax(0,1fr)_minmax(240px,.51fr)]":"xl:grid-cols-[minmax(155px,.75fr)_minmax(0,2.4fr)_minmax(255px,1.15fr)]")}>
      {(!isDraft||cart.groups.length>1)&&<nav aria-label="Marques du panier" className={"flex min-w-0 gap-2 overflow-auto p-2 "+(isDraft?"md:col-span-2 ":"xl:sticky xl:top-24 xl:flex-col ")+surface}>
        {!isDraft&&<p className={"hidden px-2 pt-2 xl:block "+micro}>Dans le panier</p>}
        {cart.groups.map(g=><a key={g.brand.slug} href={"#panier-"+g.brand.slug} className="flex min-h-11 shrink-0 items-center gap-2 rounded-lg px-2 py-2 text-xs font-bold hover:bg-[#faf4eb]">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#f5efe5] text-[10px]">{g.brand.name.slice(0,2).toLocaleUpperCase("fr")}</span><span>{g.brand.name}<span className="block font-medium text-[#515d6b]">{g.lines.length} réf.</span></span></a>)}
      </nav>}
      <div className="space-y-3">
        {cart.groups.map(g=><article id={"panier-"+g.brand.slug} key={g.brand.slug} className={"min-w-0 scroll-mt-24 p-3 sm:p-5 "+surface}>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div><h3 className="text-xl font-bold">{g.brand.name}</h3>
            <p className="text-xs text-[#515d6b]">{g.lines.length} références · {g.paid} facturées{g.free?" · "+g.free+" offertes":""}</p></div>
            <div className="sm:text-right"><p className="text-xs text-[#515d6b]">Achat actuel</p><p className="font-bold">{money(g.amount)} HT</p></div>
          </div>
          {g.mode&&onOrderMode&&<div className="mt-3 flex flex-wrap items-center gap-1.5" role="group" aria-label={"Type de demande "+g.brand.name}>
            {[["Implantation",false],["Réassort",true]].map(([label,reorder])=><button type="button" key={String(label)}
              aria-pressed={(g.mode==="reassort")===reorder} onClick={()=>onOrderMode(g.brand.slug,Boolean(reorder))}
              className="min-h-10 rounded-lg border border-[#ded9cf] bg-white px-3 text-xs font-bold aria-pressed:border-[#142941] aria-pressed:bg-[#142941] aria-pressed:text-white">{label}</button>)}
          </div>}
          {g.mode==="reassort"&&<p className="mt-2 text-xs text-[#526474]">L’offre d’implantation ne s’applique pas au réassort. Conditions à confirmer.</p>}
          <div id={cartMinimumId(g.brand.slug)} tabIndex={-1} role="group" aria-labelledby={cartMinimumId(g.brand.slug)+"-titre"}
            className={styles.cartCorrectionTarget+" mt-4 space-y-3 rounded-xl bg-[#faf7f1] p-3"}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p id={cartMinimumId(g.brand.slug)+"-titre"} className="inline-flex items-center gap-1.5 text-xs font-bold"><Target size={15} aria-hidden="true"/>Minimum de commande{g.mode==="implantation"?" · Implantation":""}</p>
              {g.minimumReached?<CheckPill>Atteint</CheckPill>:<span className="text-xs font-semibold">{g.invalid?"Quantités à ajuster":!g.hasMinimum?"Non renseigné":missingMinimum({unitsLeft:g.unitsLeft??0,valueLeft:g.valueLeft??0})+" à ajouter"}</span>}
            </div>
            {g.valueMin!==null&&!g.invalid&&<Meter value={g.amount} max={g.valueMin} label={"Minimum HT de "+g.brand.name} success={!g.valueLeft}/>}
            {g.unitsMin!==null&&!g.invalid&&<Meter value={g.paid} max={g.unitsMin} label={"Minimum en unités de "+g.brand.name} success={!g.unitsLeft}/>}
            {!g.invalid&&g.hasMinimum&&!g.minimumReached&&isDraft&&<>
              <p className="text-xs text-[#515d6b]">{[
                g.unitsMin!==null?g.paid+" / "+g.unitsMin+" u. facturées":null,
                g.valueMin!==null?money(g.amount)+" / "+money(g.valueMin)+" HT":null,
              ].filter(Boolean).join(" · ")}</p>
              <div className={styles.cartCorrectionActions}>
                <button type="button" className={styles.cartCorrectionButton}
                  aria-label={"Ajuster les quantités de "+g.brand.name}
                  onClick={()=>goToCartTarget(cartLineId(g.lines[0].product.id),true)}>Ajuster les quantités <ArrowDown size={14} aria-hidden="true"/></button>
                {onBrowse&&<button type="button" className={styles.cartCorrectionButton}
                  aria-label={"Ajouter des références de "+g.brand.name}
                  onClick={()=>onBrowse(g.brand.slug)}>Ajouter des références <ArrowRight size={14} aria-hidden="true"/></button>}
              </div>
            </>}
          </div>
          {g.mode==="implantation"&&<ImplantationTier group={g} onApply={g.implantation&&onBatch?()=>onBatch(Object.fromEntries(g.implantation!.changes.map(x=>[x.id,x.qty]))):undefined}/>}
          {!g.invalid&&g.suggestion&&<NextTier offer={g.suggestion} brandName={g.brand.name} onApply={()=>g.suggestion&&onQuantity(g.suggestion.productId,g.suggestion.target)}/>}
          <div className="mt-3 divide-y divide-[#ebe4da]">
            {g.lines.map(l=>{
              const max=l.levels.at(-1), min=l.levels[0];
              const change=(side:-1|1)=>onQuantity(l.product.id,neighbourQuantity(l.product,l.qty,side));
              return <div className={styles.cartCorrectionTarget+" py-3"} id={cartLineId(l.product.id)} tabIndex={-1} role="group" aria-labelledby={cartLineId(l.product.id)+"-titre"} key={l.product.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-2.5">
                    <CartThumbnail image={l.product.image_url} brand={g.brand.name}/>
                    <div className="min-w-0"><p id={cartLineId(l.product.id)+"-titre"} className="break-words text-sm font-bold">{l.product.name}</p>
                      <p className="text-xs leading-5 text-[#515d6b]">{l.product.format&&l.product.format+" · "}{l.unit===null?"Tarif à confirmer":money(l.unit)+" HT / unité"}{!isDraft&&l.free?" · "+l.free+" offerte(s)":""}</p></div>
                  </div>
                  <div className="flex min-w-0 items-end gap-1.5">
                    {isDraft?<OfficineQuantity product={l.product} currentQty={l.qty} variant="cart" onCommit={qty=>onQuantity(l.product.id,qty)}
                      implantationGift={previewImplantationGift(g.mode==="implantation"?g.brand.implantation:undefined,selection,l.product.id)}/>
                      :<><button type="button" aria-label={"Diminuer "+l.product.name} className={icon} onClick={()=>change(-1)}><Minus size={14}/></button><span className="min-w-7 text-center text-sm font-bold tabular-nums">{l.qty}</span><button type="button" aria-label={"Augmenter "+l.product.name} className={icon} onClick={()=>change(1)}><Plus size={14}/></button></>}
                    <button type="button" aria-label={"Retirer "+l.product.name} className={icon} onClick={()=>onQuantity(l.product.id,0)}><Trash2 size={14}/></button>
                  </div>
                </div>
                {l.error&&(!isDraft||!min)&&<p className="mt-1 text-xs font-bold text-[#9b4325]">{!min?"Prix ou conditionnement non disponible. Retirez cette référence pour continuer.":"Quantité non prévue au barème · minimum "+min.qty+" u."}</p>}
                {max&&l.levels.length>1&&<details className="mt-2">
                  <summary className="flex min-h-8 cursor-pointer list-none flex-wrap items-center gap-1.5 text-xs font-bold text-[#254a72]"><ChevronDown size={14}/>Voir tous les paliers {(max.free>0||max.discount>0)&&<span className="inline-flex items-center gap-1 rounded-full bg-[#f2ede4] px-2 py-1 font-semibold text-[#414f5d]"><BadgePercent size={12} aria-hidden="true"/>Max {max.free?max.qty+" + "+max.free+" offerte(s)":"−"+num.format(max.discount/100)+" % à "+max.qty+" unités"}</span>}</summary>
                  <p className="text-[11px] text-[#52616a]">Prix par unité, hors port</p>
                  <div className="mt-2 grid gap-2 lg:grid-cols-2">{l.levels.map(t=><button type="button" key={t.qty} aria-pressed={l.qty===t.qty} className="min-w-0 min-h-11 rounded-lg border border-[#e2dbd0] p-2 text-left text-xs hover:bg-[#faf4eb] aria-pressed:border-[#9bb3a1] aria-pressed:bg-[#edf2ed]" onClick={()=>onQuantity(l.product.id,t.qty)}>
                    <strong>{t.qty} u.{t.free?" + "+t.free+" offerte"+(t.free>1?"s":""):""}</strong> · {money(t.cost)} HT la ligne
                    <TierUnitPrices product={l.product} tier={t}/>
                  </button>)}</div>
                </details>}
              </div>;
            })}
          </div>
        </article>)}
      </div>
      <aside className={"min-w-0 p-4 xl:sticky xl:top-24 sm:p-5 "+surface} aria-label="Récapitulatif professionnel">
        <p className={micro}>Récapitulatif</p><h3 className="mt-1 text-lg font-bold">{cart.groups.length} marque{cart.groups.length===1?"":"s"} dans le panier</h3>
        <dl aria-live="polite" className="mt-3 space-y-2 border-y border-[#ece5d9] py-3 text-sm">
          {cart.groups.map(g=><div key={g.brand.slug} className="flex justify-between gap-2"><dt>{g.brand.name}</dt><dd className="shrink-0 font-semibold">{money(g.amount)} HT</dd></div>)}
          <div className="flex justify-between gap-2 pt-2 font-extrabold"><dt>{cart.invalid?"Sous-total valide":"Total achat"}</dt><dd>{money(cart.amount)} HT</dd></div>
          {cart.revenuesComplete&&cart.revenue>0&&<div className="flex justify-between gap-2 text-xs"><dt>Marge brute estimée</dt><dd className="font-bold">{money(cart.revenue-cart.amount)} · {num.format(100*(cart.revenue-cart.amount)/cart.revenue)} %</dd></div>}
          {!cart.revenuesComplete&&cart.groups.filter(g=>g.revenue!==null&&g.revenue>0).map(g=><div key={g.brand.slug+":margin"} className="flex justify-between gap-2 text-xs"><dt>Marge estimée · {g.brand.name}</dt><dd className="font-bold">{money(g.margin!)} · {num.format(100*g.margin!/g.revenue!)} %</dd></div>)}
        </dl>
        {cart.revenuesComplete ? <p className="mt-1 text-[11px] leading-5 text-[#515d6b]">Au prix conseillé si tout est vendu, hors frais et remises non confirmées.</p> : <p className="mt-1 text-[11px] leading-5 text-[#515d6b]">La marge globale n’est affichée que si tous les prix de vente et taux de TVA sont confirmés.</p>}
        {cart.shipping.length>0&&<div className="mt-4 border-t border-[#ece5d9] pt-3" aria-label="Frais de livraison">
          <p className="flex items-center gap-1.5 text-sm font-bold"><Truck size={17} aria-hidden="true"/>Livraison</p>
          <p className="mt-1 text-xs text-[#515d6b]">Le franco correspond à la livraison offerte, pas au minimum de commande.</p>
        {cart.shipping.map(x=><div key={x.brandSlugs.join("+")} className="mt-2 rounded-xl border border-[#ece5d9] p-3">
          <p className="text-xs font-bold">{x.name}</p>
          {x.labels.length>1&&<p className="text-[11px] text-[#515d6b]">{x.labels.join(" + ")}</p>}
          {x.threshold!==null&&x.valid&&<div className="my-2 space-y-1.5"><p className="flex flex-wrap justify-between gap-x-2 text-[11px] font-semibold tabular-nums text-[#515d6b]"><span>{money(x.amount)} HT</span><span>Franco : {money(x.threshold)} HT</span></p><Meter value={x.amount} max={x.threshold} label={"Franco de "+x.name} success={x.left===0}/></div>}
          {!x.valid?<p className="mt-1 text-xs">Le port sera calculé après correction des quantités.</p>:x.left===0?<CheckPill>Livraison offerte</CheckPill>:
            x.left===null?<p className="mt-1 text-xs">Conditions de livraison à confirmer.</p>:
            <p className="mt-1 text-xs"><strong>{money(x.left)} HT</strong> pour la livraison offerte. {x.fee!==null?"Port : "+money(x.fee)+" HT.":"Frais de port à confirmer."}</p>}
        </div>)}
        </div>}
        
        {actionLabel&&(actionHref&&!cart.invalid&&!cart.knownMinimumBlocked?<a className={"mt-3 w-full "+action} href={actionHref}>{actionLabel}<ArrowRight size={16}/></a>:
          <button type="button" className={"mt-3 w-full "+action} disabled={cart.invalid||cart.knownMinimumBlocked||!onAction} onClick={onAction}>{actionLabel}<ArrowRight size={16}/></button>)}
        <p className="mt-1 text-[11px] text-[#515d6b]">{isDraft?(requestAvailable?"Demande de devis sans engagement, destinée uniquement à TR1 PHARMA.":"Brouillon uniquement. Aucun envoi à l’officine ou aux marques."):"Aucun paiement. La demande reste à confirmer par TR1 et les marques."}</p>
      </aside>
    </div>}
  </section>;
}
