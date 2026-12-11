"use client";

import {useState} from "react";
import {ArrowDown, ArrowRight, ArrowUpRight, BadgePercent, Check, ChevronDown, Minus, Plus, ShoppingBag, Target, Trash2, TrendingUp, Truck} from "lucide-react";
import {guidedCart, type CartQuantities, type FreightGroup, type OfficineBrand, type OfficineProduct} from "@/lib/catalogue/officine-cart";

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

function NextTier({offer,onApply}:{offer:TierSuggestion;onApply:()=>void}) {
  const {comparison,moreMargin}=offer;
  const scope=comparison?.scope==="product"?"Sur cette référence":"Sur cette marque";
  const relative=comparison?.relativeGain;
  const hasRelative=relative!=null&&relative>=0.05;
  const rateDelta=comparison?comparison.projectedRate-comparison.currentRate:0;
  const showRateDelta=Math.abs(rateDelta)>=0.05;
  const unitLabel=offer.free?"par unité livrée":"par unité";
  const currentQty=offer.target-offer.unitDelta;
  return <section aria-label="Gain au prochain palier" className="mt-4 overflow-hidden rounded-xl border border-[#213e58] bg-[#142941] text-white">
    <div className="bg-gradient-to-br from-[#18324c] to-[#142941] p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.15em] text-[#ffcea9]"><TrendingUp size={16} aria-hidden="true"/> Prochain palier</p>
        <span className="shrink-0 rounded-full bg-white/10 px-2 py-1 text-[10px] font-semibold tabular-nums text-[#e2eaf1]">{currentQty} → {offer.target} u.</span>
      </div>
      <div aria-live="polite">
        {comparison&&moreMargin!==null ? <>
          <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <p className="text-[clamp(1.95rem,5vw,2.6rem)] leading-none font-extrabold tracking-tight text-[#b8f1cc]">+{money(moreMargin)}</p>
            {hasRelative&&<span className="inline-flex items-center gap-0.5 rounded-full bg-[#c4f6d8] px-2.5 py-1 text-xs font-extrabold whitespace-nowrap text-[#163b2b]"><ArrowUpRight size={13} aria-hidden="true"/>{percent.format(relative)} %</span>}
          </div>
          <p className="mt-1.5 text-sm font-bold text-[#e8f4ec]">de marge brute estimée en plus</p>
          <p className="mt-0.5 text-xs text-[#b8c5d2]">{scope}, si tout est vendu au prix conseillé, hors frais.</p>
          <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-stretch gap-1.5 sm:gap-2">
            <div className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-2 sm:px-3">
              <p className="text-[11px] font-semibold text-[#d3dfe9]">{comparison.scope==="product"?"Marge actuelle":"Panier actuel"}</p>
              <p className="mt-0.5 text-base font-bold tabular-nums">{money(comparison.current)}</p>
              <p className="text-[11px] font-semibold text-[#d3dfe9]">{num.format(comparison.currentRate)} % de taux</p>
            </div>
            <ArrowRight size={15} className="self-center text-[#b8c5d2]" aria-hidden="true"/>
            <div className="rounded-lg border border-[#63a383] bg-[#24443f] px-2.5 py-2 sm:px-3">
              <p className="text-[11px] font-semibold text-[#d6f1e2]">Au palier suivant</p>
              <p className="mt-0.5 text-base font-extrabold tabular-nums text-[#dcfae7]">{money(comparison.projected)}</p>
              <p className="text-[11px] font-semibold text-[#d6f1e2]">{num.format(comparison.projectedRate)} % de taux</p>
            </div>
          </div>
          {showRateDelta&&<p className="mt-1.5 text-[11px] text-[#d3dfe9]">Taux de marge sur le prix de vente HT : <strong>{percent.format(rateDelta)} point{Math.abs(rateDelta)>=2?"s":""}</strong>.</p>}
        </>:<>
          <p className="mt-3 text-xl font-extrabold text-[#b8f1cc]">Meilleur prix par unité</p>
          <p className="mt-1 text-xs text-[#d3dfe9]">Marge non estimée : prix de vente conseillé ou TVA à confirmer.</p>
        </>}
      </div>
    </div>
    <div className="flex flex-wrap items-center justify-between gap-3 bg-[#f7f3eb] p-3 text-[#142941] sm:px-5 sm:py-4">
      <div className="min-w-0">
        <p className="text-sm font-bold">{offer.name}</p>
        <p className="mt-0.5 text-xs leading-5 text-[#414f5d]">
          {money(offer.currentEffective)} → <strong>{money(offer.nextEffective)} HT</strong> {unitLabel}
          {offer.free>0&&<> · <strong>{offer.free} offerte{offer.free>1?"s":""}</strong></>}
        </p>
        <p className="text-xs leading-5 text-[#414f5d]">Écart d’achat : <strong>{offer.addedCost>0?"+":""}{money(offer.addedCost)} HT</strong></p>
      </div>
      <button type="button" className={"w-full sm:w-auto "+nextAction} aria-label={"Ajouter "+offer.unitDelta+" unités de "+offer.name} onClick={onApply}><Plus size={16} aria-hidden="true"/>Ajouter {offer.unitDelta} u.</button>
    </div>
  </section>;
}
export function GuidedOfficineCart({products,brands,selection,onQuantity,freight=[],actionLabel,actionHref,onAction,mode="order"}:{
  products:OfficineProduct[];brands:OfficineBrand[];selection:CartQuantities;onQuantity:(id:string,n:number)=>void;
  freight?:FreightGroup[];actionLabel?:string;actionHref?:string;onAction?:()=>void;mode?:"order"|"draft";
}) {
  const cart=guidedCart(products,brands,selection,freight);
  const ready=cart.groups.filter(x=>x.minimumReached).length;
  const noMinimum=cart.groups.some(x=>!x.hasMinimum);
  const isDraft=mode==="draft";
  return <section id="panier" className="scroll-mt-24 text-[#142941]">
    <header className="rounded-2xl bg-[#142941] p-5 text-white sm:flex sm:items-end sm:justify-between sm:gap-6 sm:p-7">
      <div><p className="text-[11px] font-bold uppercase tracking-[.18em] text-[#fac59d]">Espace officine · TR1 PHARMA</p><h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Mon panier</h2>
      <p className="mt-2 max-w-xl text-sm leading-6 text-[#e7edf3]">Une sélection multimarque, avec les conditions, le prochain palier et la livraison au bon endroit.</p></div>
      <div className="mt-4 shrink-0 sm:mt-0 sm:text-right"><p className="text-xl font-bold">{money(cart.amount)} HT</p><p className="text-xs text-[#e7edf3]">{cart.references} réf. · {cart.paid} facturées{cart.free?" · "+cart.free+" offertes":""}</p></div>
    </header>
    {!cart.references ? <div className={"mt-4 p-6 text-center "+surface}><ShoppingBag size={25} className="mx-auto text-[#8e6e52]" aria-hidden="true"/><p className="mt-2 font-semibold">Votre panier est vide</p><p className="mt-1 text-sm text-[#515d6b]">Ajoutez une référence du catalogue pour voir les conditions qui s’appliquent à votre sélection.</p><a className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-bold underline" href="#produits">Explorer les références <ArrowDown size={16}/></a></div>
    : <div className="mt-4 grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(155px,.75fr)_minmax(0,2.4fr)_minmax(255px,1.15fr)]">
      <nav aria-label="Marques du panier" className={"flex min-w-0 gap-2 overflow-auto p-2 xl:sticky xl:top-24 xl:flex-col "+surface}>
        <p className={"hidden px-2 pt-2 xl:block "+micro}>Dans le panier</p>
        {cart.groups.map(g=><a key={g.brand.slug} href={"#panier-"+g.brand.slug} className="flex min-h-11 shrink-0 items-center gap-2 rounded-lg px-2 py-2 text-xs font-bold hover:bg-[#faf4eb]">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#f5efe5] text-[10px]">{g.brand.name.slice(0,2).toLocaleUpperCase("fr")}</span><span>{g.brand.name}<span className="block font-medium text-[#515d6b]">{g.lines.length} réf.</span></span></a>)}
      </nav>
      <div className="space-y-4">
        {cart.groups.map(g=><article id={"panier-"+g.brand.slug} key={g.brand.slug} className={"min-w-0 scroll-mt-24 p-4 sm:p-5 "+surface}>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div><p className={micro}>Votre sélection</p><h3 className="mt-1 text-xl font-bold">{g.brand.name}</h3>
            <p className="text-xs text-[#515d6b]">{g.lines.length} références · {g.paid} facturées{g.free?" · "+g.free+" offertes":""}</p></div>
            <div className="sm:text-right"><p className="font-bold">{money(g.amount)} HT</p>{g.margin!==null&&g.revenue!==null&&g.revenue>0?<p className="text-xs text-[#515d6b]">Marge estimée : {money(g.margin)} · {num.format(g.margin/g.revenue*100)} %</p>:<p className="text-xs text-[#515d6b]">Marge à confirmer</p>}</div>
          </div>
          {!g.invalid&&g.suggestion&&<NextTier offer={g.suggestion} onApply={()=>g.suggestion&&onQuantity(g.suggestion.productId,g.suggestion.target)}/>}
          <div className="mt-4 space-y-3 rounded-xl bg-[#faf7f1] p-3">
            <div className="flex flex-wrap items-center justify-between gap-2"><p className="inline-flex items-center gap-1.5 text-xs font-bold"><Target size={15}/>Minimum de commande</p>
              {g.minimumReached?<CheckPill>Atteint</CheckPill>:<span className="text-xs font-semibold">{g.invalid?"Quantités à ajuster":!g.hasMinimum?"À confirmer":(g.valueLeft?money(g.valueLeft)+" HT à ajouter":"")+(g.unitsLeft?(g.valueLeft?" · ":"")+g.unitsLeft+" u. à ajouter":"")}</span>}</div>
            {g.valueMin!==null&&!g.invalid&&<Meter value={g.amount} max={g.valueMin} label={"Minimum HT de "+g.brand.name} success={!g.valueLeft}/>}
            {g.unitsMin!==null&&!g.invalid&&<Meter value={g.paid} max={g.unitsMin} label={"Minimum en unités de "+g.brand.name} success={!g.unitsLeft}/>}
          </div>
          <div className="mt-3 divide-y divide-[#ebe4da]">
            {g.lines.map(l=>{
              const max=l.levels.at(-1), min=l.levels[0], exact=l.product.exact;
              const change=(side:number)=>{
                const prev=l.levels.filter(x=>x.qty<l.qty).at(-1)?.qty??0, next=l.levels.find(x=>x.qty>l.qty)?.qty??l.qty;
                const to=exact?(side>0?next:prev):(side>0?Math.min(5000,l.qty+l.product.qty_step):l.qty<=l.product.min_qty?0:l.qty-l.product.qty_step);
                onQuantity(l.product.id,to);
              };
              return <div className="py-3" key={l.product.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-2.5">
                    <CartThumbnail image={l.product.image_url} brand={g.brand.name}/>
                    <div className="min-w-0"><p className="break-words text-sm font-bold">{l.product.name}</p>
                      <p className="text-xs leading-5 text-[#515d6b]">{l.product.format&&l.product.format+" · "}{l.unit===null?"Tarif à confirmer":money(l.unit)+" HT / unité"}{l.free?" · "+l.free+" offerte(s)":""}</p></div>
                  </div>
                  <div className="flex items-center gap-1.5"><button type="button" aria-label={"Diminuer "+l.product.name} className={icon} onClick={()=>change(-1)}><Minus size={14}/></button><span className="min-w-7 text-center text-sm font-bold tabular-nums">{l.qty}</span><button type="button" aria-label={"Augmenter "+l.product.name} className={icon} onClick={()=>change(1)}><Plus size={14}/></button><button type="button" aria-label={"Retirer "+l.product.name} className={icon} onClick={()=>onQuantity(l.product.id,0)}><Trash2 size={14}/></button></div>
                </div>
                {l.error&&<p className="mt-1 text-xs font-bold text-[#9b4325]">Quantité non prévue au barème{min?" · minimum "+min.qty+" u.":""}.</p>}
                {max&&(max.discount>0||max.free>0)&&<details className="mt-2">
                  <summary className="flex min-h-8 cursor-pointer list-none flex-wrap items-center gap-1.5 text-xs font-bold text-[#254a72]"><ChevronDown size={14}/>Voir tous les paliers <span className="inline-flex items-center gap-1 rounded-full bg-[#f2ede4] px-2 py-1 font-semibold text-[#414f5d]"><BadgePercent size={12} aria-hidden="true"/>Max {max.free?max.qty+" + "+max.free+" offerte(s)":"−"+num.format(max.discount/100)+" % à "+max.qty+" unités"}</span></summary>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">{l.levels.map(t=><button type="button" key={t.qty} className="min-h-11 rounded-lg border border-[#e2dbd0] p-2 text-left text-xs hover:bg-[#faf4eb]" onClick={()=>onQuantity(l.product.id,t.qty)}><strong>{t.qty} u.{t.free?" + "+t.free+" offerte(s)":""}</strong> · {money(t.cost)} HT<br/>{money(t.effective)} HT par unité livrée</button>)}</div>
                </details>}
              </div>;
            })}
          </div>
        </article>)}
      </div>
      <aside className={"min-w-0 p-4 xl:sticky xl:top-24 sm:p-5 "+surface} aria-label="Récapitulatif professionnel">
        <p className={micro}>Récapitulatif</p><h3 className="mt-1 text-lg font-bold">{cart.groups.length} marque{cart.groups.length===1?"":"s"} dans le panier</h3>
        <p className="mt-1 text-xs text-[#515d6b]">{ready>0?ready+" minimum"+(ready===1?"":"s")+" atteint"+(ready===1?"":"s"):"Aucun minimum confirmé"}{noMinimum?" · d’autres conditions à confirmer":""}</p>
        <dl aria-live="polite" className="mt-3 space-y-2 border-y border-[#ece5d9] py-3 text-sm">
          {cart.groups.map(g=><div key={g.brand.slug} className="flex justify-between gap-2"><dt>{g.brand.name}</dt><dd className="shrink-0 font-semibold">{money(g.amount)} HT</dd></div>)}
          <div className="flex justify-between gap-2 pt-2 font-extrabold"><dt>{cart.invalid?"Sous-total valide":"Total achat"}</dt><dd>{money(cart.amount)} HT</dd></div>
          {cart.revenuesComplete&&cart.revenue>0&&<div className="flex justify-between gap-2 text-xs"><dt>Marge brute estimée</dt><dd className="font-bold">{money(cart.revenue-cart.amount)} · {num.format(100*(cart.revenue-cart.amount)/cart.revenue)} %</dd></div>}
        </dl>
        {cart.revenuesComplete ? <p className="mt-1 text-[11px] leading-5 text-[#515d6b]">Au prix conseillé si tout est vendu, hors frais et remises non confirmées.</p> : <p className="mt-1 text-[11px] leading-5 text-[#515d6b]">La marge globale n’est affichée que si tous les prix de vente et taux de TVA sont confirmés.</p>}
        {cart.shipping.map(x=><div key={x.brandSlugs.join("+")} className="mt-3 rounded-xl border border-[#ece5d9] p-3">
          <p className="flex items-center gap-1.5 text-xs font-bold"><Truck size={15}/>Franco {x.name}</p>
          {x.labels.length>1&&<p className="text-[11px] text-[#515d6b]">{x.labels.join(" + ")}</p>}
          {x.threshold!==null&&x.valid&&<div className="my-2 space-y-1.5"><p className="flex justify-between gap-2 text-[11px] font-semibold tabular-nums text-[#515d6b]"><span>{money(x.amount)} HT</span><span>Seuil : {money(x.threshold)} HT</span></p><Meter value={x.amount} max={x.threshold} label={"Franco de "+x.name} success={x.left===0}/></div>}
          {!x.valid?<p className="mt-1 text-xs">Vérifiez les quantités.</p>:x.left===0?<CheckPill>Franco atteint</CheckPill>:x.left===null?<p className="mt-1 text-xs">Seuil à confirmer</p>:<p className="mt-1 text-xs"><strong>{money(x.left)} HT</strong> pour le franco. {x.fee!==null?"Port : "+money(x.fee)+" HT.":"Frais de port à confirmer."}</p>}
        </div>)}
        <p className="mt-3 text-[11px] leading-5 text-[#515d6b]">Le franco concerne les frais de port. Il ne valide pas à lui seul une commande.</p>
        {actionLabel&&(actionHref&&!cart.invalid&&!cart.knownMinimumBlocked?<a className={"mt-3 w-full "+action} href={actionHref}>{actionLabel}<ArrowRight size={16}/></a>:
          <button type="button" className={"mt-3 w-full "+action} disabled={cart.invalid||cart.knownMinimumBlocked||!onAction} onClick={onAction}>{actionLabel}<ArrowRight size={16}/></button>)}
        <p className="mt-1 text-[11px] text-[#515d6b]">{isDraft?"Brouillon uniquement. Aucun envoi à l’officine ou aux marques.":"Aucun paiement. La demande reste à confirmer par TR1 et les marques."}</p>
      </aside>
    </div>}
  </section>;
}
