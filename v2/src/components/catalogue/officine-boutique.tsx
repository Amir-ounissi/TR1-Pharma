"use client";
import type {SalesBrand} from "@/lib/catalogue/sales-brand-book.server";
import {SalesDirectory,SalesNav,SalesSheet,SalesTerms,type SalesView} from "./sales-brand-book";
import {BrandBadges,BrandBenefitNote} from "@/components/catalogue/brand-benefits";

import {useEffect,useMemo,useRef,useState,type ReactNode} from "react";
import {ArrowRight,CalendarDays,ChevronRight,ClipboardList,ExternalLink,LockKeyhole,Plus,Search,ShoppingBag,SlidersHorizontal,TrendingUp,Truck,X} from "lucide-react";
import {ProductImage} from "@/app/(public)/vitrine/product-image";
import {cartCents,cartLine,previewImplantationGift,priceChoices,type OfficineProduct} from "@/lib/catalogue/officine-cart";
import {brandTerms} from "@/lib/catalogue/implantation";
import {OfficineQuantity} from "./officine-quantity";
import {RestrictedDraftSummary,useRestrictedDraft} from "./restricted-draft-cart";
import {prepareCatalogue,refineCatalogue,uniqueCatalogue,type FacetOption} from "@/lib/catalogue/officine-facets";
import type {ProductDuration} from "@/lib/catalogue/product-duration";
import type {CompositionView} from "@/lib/catalogue/product-composition";
import type {vogTechnicalDetails} from "@/lib/catalogue/vog-technical";
import type {PresentationBrand} from "./restricted-commercial-presentation";
import styles from "./officine-boutique.module.css";

export type BoutiqueItem={
  id:string;brandSlug:string;brand:string;name:string;format?:string|null;ean:string|null;image:string|null;
  category?:string|null;description?:string|null;composition?:CompositionView|null;duration?:ProductDuration|null;cartProduct:OfficineProduct|null;vogPrice?:number|null;
  technical?:ReturnType<typeof vogTechnicalDetails>;
};
type Props={
  sales?:boolean; sheets?:SalesBrand[];
  pharmacy:{name:string;city:string|null};expiresLabel:string|null;brands:PresentationBrand[];
  purchaseItems:BoutiqueItem[];discoveryItems:BoutiqueItem[];
  vogItems:BoutiqueItem[];vogSnapshot:string;
};
const euro=new Intl.NumberFormat("fr-FR",{style:"currency",currency:"EUR"});
const date=new Intl.DateTimeFormat("fr-FR",{dateStyle:"medium",timeZone:"Europe/Paris"});
const cash=(cents:number)=>euro.format(cents/100);
const ht=(value:Parameters<typeof cartCents>[0])=>{const amount=cartCents(value);return amount===null?null:cash(amount)+" HT";};
const countLabel=(n:number,singular:string,plural=singular+"s")=>n+" "+(n===1?singular:plural);
const korean=new Set(["beauty-of-joseon","biodance","cosrx","dr-althea","medicube","abib","anua","arencia","celimax","round-lab","skin1004","sungboon-editor"]);
const INITIAL=36;
const BATCH=36;

function ItemPrice({item}:{item:BoutiqueItem}){
  const {selection,cart}=useRestrictedDraft();
  const product=item.cartProduct;
  if(!product){
    const vog=ht(item.vogPrice);
    return <p className={styles.price}>{vog?<>{vog} <small>/ unité · barème</small></>:<small>{korean.has(item.brandSlug)?"Conditions non partagées":"Tarif à confirmer"}</small>}</p>;
  }
  const qty=selection[product.id]||0;
  const levels=priceChoices(product);
  const unit=(qty&&product.salesMask&&cart.pooledPrice?cart.pooledPrice:qty?cartLine(product,qty).unit:levels[0]?.unit)??null;
  return <p className={styles.price}>{unit===null?"Tarif à confirmer":<>{cash(unit)} <small>HT / unité</small></>}</p>;
}

function ItemQuantity({product,detail=false,onTiers}:{product:OfficineProduct;detail?:boolean;onTiers?:()=>void}){
  const {selection,set,brands,options,cart,salesAction}=useRestrictedDraft();
  const quoted=salesAction&&product.brand_slug==="biodance"?
    cart.groups.find(g=>g.brand.slug===product.brand_slug)?.lines.find(l=>l.product.id===product.id)?.product:undefined;
  const offer=options.reorderBrands?.includes(product.brand_slug)?undefined:brands.find(brand=>brand.slug===product.brand_slug)?.implantation;
  return <OfficineQuantity product={quoted??product} currentQty={selection[product.id]??0} variant={detail?"detail":"card"}
    onCommit={qty=>set(product.id,qty)} onTiers={onTiers} implantationGift={previewImplantationGift(offer,selection,product.id)}/>;
}

function ProductMentions({item,compact=false}:{item:BoutiqueItem;compact?:boolean}) {
  const mentions=item.composition?.mentions??[];
  if(!mentions.length)return null;
  return <ul aria-label="Mentions de la marque" className={styles.mentions}>{(compact?mentions.slice(0,1):mentions).map(m=>
    <li className={m.startsWith("Contient")?styles.allergen:undefined} key={m}>{m}</li>)}</ul>;
}

function PackDuration({duration,detail=false}:{duration?:ProductDuration|null;detail?:boolean}){
  if(!duration)return null;
  const label=duration.kind==="course"?"Cure indiquée":"Durée par boîte";
  return <p className={styles.packDuration+(detail?" "+styles.packDurationDetail:"")}><CalendarDays size={13} aria-hidden="true"/><span>{label} : <strong>{duration.label}</strong></span></p>;
}

const hasComposition=(c?:CompositionView|null)=>Boolean(c&&(c.ingredients||c.actives||c.declaration||c.verificationNote));
const declaredCompositionUrl="https://www.data.gouv.fr/datasets/declarations-de-complements-alimentaires/";

function ItemCard({item,onDetails}:{item:BoutiqueItem;onDetails:(composition?:boolean)=>void}){
  const product=item.cartProduct;
  return <article className={styles.card}>
    <button type="button" className={styles.media} onClick={()=>onDetails()} aria-label={"Voir la fiche de "+item.name}>
      <ProductImage productId={item.id} src={item.image} name={item.name} brand={item.brand} compact className={styles.productImage}/>
    </button>
    <div className={styles.cardBody}>
      <span className={styles.cardBrand}>{item.brand}</span>
      <h3><button type="button" onClick={()=>onDetails()}>{item.name}</button></h3>
      <p className={styles.format}>{item.format||item.category||"\u00a0"}</p>
      <PackDuration duration={item.duration}/>
      <ProductMentions item={item} compact/>
      <div className={styles.cardBottom}>
        {product?<ItemQuantity product={product} onTiers={()=>onDetails()}/>
          :<><ItemPrice item={item}/><button type="button" className={styles.secondary} onClick={()=>onDetails()}>Voir la fiche <ChevronRight size={14} aria-hidden="true"/></button></>}
        {(hasComposition(item.composition)||item.technical)&&<button type="button" className={styles.compositionLink} onClick={()=>onDetails(true)}
          aria-label={(hasComposition(item.composition)?"Composition":"Détails techniques")+" : "+item.name}>
          <ClipboardList size={14} aria-hidden="true"/>{hasComposition(item.composition)?"Composition":"Détails techniques"}</button>}
      </div>
    </div>
  </article>;
}

function Dialog({children,label,wide,startAtComposition,onClose}:{children:ReactNode;label:string;wide?:boolean;startAtComposition?:boolean;onClose:()=>void}){
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const dialog=ref.current;
    const previouslyFocused=document.activeElement instanceof HTMLElement?document.activeElement:null;
    dialog?.showModal();
    if(startAtComposition){
      const section=dialog?.querySelector<HTMLElement>("[data-product-composition]");
      section?.focus({preventScroll:true});
      section?.scrollIntoView({block:"start"});
    }
    return ()=>{
      dialog?.close();
      if(previouslyFocused?.isConnected)previouslyFocused.focus({preventScroll:true});
    };
  },[startAtComposition]);
  return <dialog ref={ref} className={wide?styles.wideDialog:styles.dialog} aria-label={label}
    onCancel={e=>{e.preventDefault();onClose();}} onClick={e=>{if(e.target===e.currentTarget)onClose();}}>
    <div className={styles.dialogInner}>
      <div className={styles.dialogTop}><p>{label}</p><button aria-label="Fermer" type="button" onClick={onClose}><X size={21}/></button></div>
      <div className={styles.dialogBody}>{children}</div>
    </div>
  </dialog>;
}

function CompositionPanel({item}:{item:BoutiqueItem}){
  const composition=item.composition, declared=composition?.declaration, tech=item.technical;
  const technicalOnly=Boolean(tech&&!hasComposition(composition));
  const isInci=item.brandSlug==="mayilor"||item.brandSlug==="mel-uniq"||item.brandSlug==="vog-protect"||korean.has(item.brandSlug);
  return <section tabIndex={-1} data-product-composition className={styles.compositionPanel} aria-labelledby="titre-composition">
    <h3 id="titre-composition">{technicalOnly?"Détails techniques":"Composition"}</h3>
    <ProductMentions item={item}/>
    {composition?.ingredients?
      <div><h4>{isInci?"Liste INCI":"Liste des ingrédients"}</h4><p>{composition.ingredients}</p></div>:
      !declared&&!technicalOnly&&composition?.actives&&<div><h4>Actifs / ingrédients principaux</h4><p>{composition.actives}</p></div>}
    {declared&&<div>
      <h4>Ingrédients déclarés dans Compl’Alim</h4>
      <dl className={styles.detailFacts}>
        {!!declared.actives.length&&<div><dt>Actifs</dt><dd>{declared.actives.join(" ; ")}</dd></div>}
        {!!declared.excipients.length&&<div><dt>Excipients</dt><dd>{declared.excipients.join(" ; ")}</dd></div>}
        {!!declared.additives.length&&<div><dt>Additifs</dt><dd>{declared.additives.join(" ; ")}</dd></div>}
      </dl>
      <p className={styles.compositionNote}>Données du déclarant, distinctes de la liste imprimée sur l’emballage.</p>
      <a href={declaredCompositionUrl} target="_blank" rel="noopener noreferrer">Compl’Alim, déclaration n° {declared.id} <ExternalLink size={13} aria-hidden="true"/></a>
    </div>}
    {composition?.verificationNote&&<p className={styles.evidenceNote}>{composition.verificationNote}</p>}
    {!composition?.ingredients&&!declared&&!technicalOnly&&!composition?.verificationNote&&
      <p className={styles.compositionNote}>{composition?.actives?"Liste complète non renseignée dans le catalogue.":"Composition non renseignée dans le catalogue."}</p>}
    {composition?.source&&<a href={composition.source} target="_blank" rel="noopener noreferrer">{item.brandSlug==="vog-protect"?"Fiche fournisseur":"Source marque"} <ExternalLink size={13} aria-hidden="true"/></a>}
    {!technicalOnly&&<p className={styles.compositionNote}>Vérifiez la liste sur l’emballage de la référence.</p>}
    {tech&&<>
      {!technicalOnly&&<h4>Détails techniques</h4>}
      <dl className={styles.detailFacts}>
        <div><dt>Référence fournisseur</dt><dd>{tech.reference}</dd></div>
        {tech.dimensions&&<div><dt>Dimensions indiquées</dt><dd>{tech.dimensions}</dd></div>}
        {tech.unitsPerPack!==null&&<div><dt>Conditionnement</dt><dd>{tech.unitsPerPack} unité{tech.unitsPerPack===1?"":"s"} par colis</dd></div>}
      </dl>
      {tech.page!==null&&<p className={styles.compositionNote}>Référence repérée dans le catalogue Vog Protect, décembre 2026, page {tech.page}.</p>}
    </>}
  </section>;
}

function ItemDetails({item}:{item:BoutiqueItem}){
  const p=item.cartProduct;
  return <div className={styles.detail}>
    <div className={styles.detailImage}><ProductImage productId={item.id} src={item.image} name={item.name} brand={item.brand} compact className={styles.productImage}/></div>
    <div>
      <p className={styles.cardBrand}>{item.brand}</p><h2>{item.name}</h2>
      <p className={styles.format}>{[item.format,item.category,item.ean?"EAN "+item.ean:null].filter(Boolean).join(" · ")}</p>
      <PackDuration duration={item.duration} detail/>
      {!p&&<ItemPrice item={item}/>}
      <CompositionPanel item={item}/>
      {item.description&&item.description!==item.composition?.actives&&<details className={styles.productDescription}><summary>Présentation du produit</summary><p className={styles.description}>{item.description}</p></details>}
      {p?<div className={styles.detailOrder}>
        <ItemQuantity product={p} detail/>
        {p.retail_ttc!=null&&Number(p.retail_ttc)>0&&<p className={styles.orderHint}>Prix de vente conseillé : {euro.format(Number(p.retail_ttc))} TTC</p>}
      </div>:<p className={styles.description}>{item.vogPrice!=null?"Conditionnement non renseigné : vérifiez-le auprès de TR1 PHARMA avant de sélectionner cette référence.":korean.has(item.brandSlug)?"Cette référence est consultable sans les conditions commerciales.":"Conditions à confirmer auprès de votre contact TR1 PHARMA."}</p>}
    </div>
  </div>;
}

function BrandTerms({brand,sales}:{brand:PresentationBrand;sales:boolean}){
  const [rule,details]=brandTerms(brand.slug);
  const scope=useRestrictedDraft().brands;
  const shared=brand.slug==="biodance"||brand.slug==="beauty-of-joseon"||brand.slug==="dr-althea"
    ?["biodance","beauty-of-joseon","dr-althea"]:["vitalora","bloomster","noto"].includes(brand.slug)?["vitalora","bloomster","noto"]:[];
  const restricted=shared.some(slug=>!scope.some(b=>b.slug===slug));
  const t=brand.terms;
  const fields=[
    ["Minimum de commande",ht(t?.minimum_order_ht)],
    ["Quantité minimale",t?.minimum_order_units==null?null:countLabel(t.minimum_order_units,"unité")],
    ["Franco",ht(t?.free_shipping_from_ht)],
    ["Frais de port",ht(t?.shipping_fee_ht)],
  ].filter((field):field is [string,string]=>field[1]!==null);
  return <div className={styles.conditions}>
    <h2>{brand.name}</h2>
    <BrandBadges slug={brand.slug}/><BrandBenefitNote slug={brand.slug}/>
    {sales&&!brand.implantation&&<section><h3>{rule}</h3>
      <p>{restricted?"Les conditions de livraison dépendent de la sélection. TR1 confirme le port avant validation.":details}</p></section>}
    {brand.implantation&&<section><h3>Implantation VK SWISS</h3><p>24 unités payantes minimum, en panaché. À partir de 12 unités payantes sur chacune des 6 références : 1 offerte par référence, soit 72 payantes + 6 offertes.</p><p>Offre d’implantation uniquement. Pour un réassort, sélectionnez « Réassort » dans le panier.</p></section>}
    {fields.length>0&&<dl className={styles.termsGrid}>{fields.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>}
    {brand.offers.map(o=>{
      const bullets=[
        o.min_distinct_references!=null?countLabel(o.min_distinct_references,"référence")+" minimum":null,
        o.min_units_per_reference!=null?countLabel(o.min_units_per_reference,"unité")+" par référence":null,
        o.free_units_per_reference!=null?countLabel(o.free_units_per_reference,"unité offerte","unités offertes")+" par référence":null,
        o.min_total_paid_units!=null?countLabel(o.min_total_paid_units,"unité facturée","unités facturées")+" minimum":null,
        ht(o.min_order_ht)?"Minimum : "+ht(o.min_order_ht):null,
        ht(o.fixed_pack_ht)?"Prix du pack : "+ht(o.fixed_pack_ht):null,
        o.discount_pct!=null?"Remise : "+o.discount_pct+" %":null,
        o.offer_conditions,o.plv_commitment?"PLV : "+o.plv_commitment:null,o.training_commitment?"Formation : "+o.training_commitment:null,
        o.shipping_terms?"Livraison : "+o.shipping_terms:null,
        o.valid_from?"À partir du "+date.format(new Date(o.valid_from)):null,o.valid_until?"Jusqu’au "+date.format(new Date(o.valid_until)):null,
      ].filter((value):value is string=>Boolean(value));
      return <section key={o.id}><h3>{o.title}</h3>{o.summary&&<p>{o.summary}</p>}
        {bullets.length>0&&<ul>{bullets.map((line,i)=><li key={i}>{line}</li>)}</ul>}
        {!!o.lines?.length&&<ul>{o.lines.map((l,i)=><li key={l.product_id+":"+i}>{l.product_name} : {l.paid_units} payées, {l.free_units} offertes{l.line_note&&" · "+l.line_note}</li>)}</ul>}
      </section>;
    })}
    {brand.slug==="bloomster"&&<section><h3>Avantages par référence</h3><p>6 achetées + 1 offerte ou 12 achetées + 3 offertes, par référence au barème confirmé.</p></section>}
    {!sales&&fields.length===0&&!brand.offers.length&&!brand.implantation&&brand.slug!=="bloomster"&&<p>Informations à confirmer auprès de TR1 PHARMA.</p>}
    {brand.offers.length>0&&<p className={styles.orderHint}>Les autres packs d’implantation ne sont pas ajoutés automatiquement au panier.</p>}
  </div>;
}

function MiniCart({onOpen}:{onOpen:()=>void}){
  const {cart,salesAction,checkout}=useRestrictedDraft();
  if(salesAction&&checkout.receipt)return <aside className={styles.mini} aria-label="Bon de commande">
    <h2>Bon {checkout.receipt.reference}</h2><p className={styles.cartNote}>Reçu par TR1 · En attente de validation</p>
    <button className={styles.darkButton} type="button" onClick={onOpen}>Voir le bon <ArrowRight size={16}/></button>
    <button type="button" className={styles.textButton} onClick={checkout.reset}>Nouvelle commande</button>
  </aside>;
  const next=cart.groups.find(g=>g.suggestion?.moreMargin);
  return <aside className={styles.mini} aria-label="Panier rapide">
    <div className={styles.miniHeading}><span><ShoppingBag size={21} aria-hidden="true"/></span><h2>Mon panier</h2><b>{cart.references}</b></div>
    {!cart.references?<div className={styles.emptyCart}><strong>Votre sélection commence ici.</strong><p>Ajoutez vos références pour retrouver le total, les remises et le franco par marque.</p></div>:
      <>
        <ul className={styles.cartBrands}>{cart.groups.map(g=><li key={g.brand.slug}><div><strong>{g.brand.name}</strong><small>{countLabel(g.lines.length,"référence")} · {countLabel(g.paid,"unité")}</small></div><b>{cash(g.amount)} HT</b></li>)}</ul>
        <div className={styles.total}><span>Achats hors port</span><strong>{cash(cart.amount)} <small>HT</small></strong></div>
        <div className={styles.miniNotices}>
          {cart.shipping.filter(s=>s.valid&&s.left!==null).slice(0,2).map(s=><p key={s.brandSlugs.join("+")}><Truck size={15} aria-hidden="true"/><span>{s.name} : {s.left===0?"franco atteint":cash(s.left!)+" HT avant le franco"}</span></p>)}
          {cart.groups.some(g=>g.implantation&&!g.implantation.achieved)&&<p><TrendingUp size={15} aria-hidden="true"/><span>VK SWISS : jusqu’à 6 unités offertes à l’implantation.</span></p>}
          {!!next?.suggestion?.moreMargin&&<p><TrendingUp size={15} aria-hidden="true"/><span>{next.brand.name} : <strong>+{cash(next.suggestion.moreMargin)} de marge brute estimée</strong> au prochain palier, si tout est vendu au prix conseillé.</span></p>}
        </div>
      </>}
    <button type="button" className={styles.darkButton} onClick={onOpen} disabled={!cart.references}>{salesAction?"Voir la commande":"Voir mon panier"} <ArrowRight size={16} aria-hidden="true"/></button>
    <p className={styles.cartNote}>Pas de paiement ni d’envoi automatique.</p>
  </aside>;
}

function FacetGroup({label,options,selected,onToggle}:{label:string;options:FacetOption[];selected:string[];onToggle:(value:string)=>void}){
  const [expanded,setExpanded]=useState(false);
  const active=new Set(selected);
  const filtered=options.filter(o=>o.count>0||active.has(o.id));
  const compact=filtered.length===9?filtered:filtered.filter((o,i)=>i<8||active.has(o.id));
  const visible=expanded?filtered:compact;
  if(!filtered.length)return null;
  return <fieldset className={styles.facetGroup}>
    <legend>{label}</legend>
    {visible.map(o=><label key={o.id} className={styles.facetChoice}>
      <input type="checkbox" checked={active.has(o.id)} onChange={()=>onToggle(o.id)} aria-label={o.name}/>
      <span>{o.name}</span><small aria-hidden="true">{o.count}</small>
    </label>)}
    {filtered.length>compact.length&&<button type="button" className={styles.facetMore} aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>
      {expanded?"Voir moins":"Voir les "+(filtered.length-compact.length)+" autres"}
    </button>}
  </fieldset>;
}

type ActiveFacets={brands:string[];categories:string[];orderableOnly:boolean};
type FiltersPanelProps={brands:FacetOption[];categories:FacetOption[];orderableCount:number;active:ActiveFacets;activeCount:number;
  onBrand:(slug:string)=>void;onCategory:(id:string)=>void;onOrderable:()=>void;onReset:()=>void};
function FiltersPanel({brands,categories,orderableCount,active,activeCount,onBrand,onCategory,onOrderable,onReset}:FiltersPanelProps){
  return <>
    <div className={styles.facetHeader}><span><SlidersHorizontal size={16} aria-hidden="true"/><strong>Filtres</strong></span>
      {activeCount>0&&<button type="button" onClick={onReset}>Effacer</button>}</div>
    <label className={styles.facetChoice+" "+styles.facetAvailability}>
      <input type="checkbox" checked={active.orderableOnly} onChange={onOrderable} aria-label="Ajoutables au panier"/>
      <span>Ajoutables au panier</span><small aria-hidden="true">{orderableCount}</small>
    </label>
    <FacetGroup label="Marques" options={brands} selected={active.brands} onToggle={onBrand}/>
    <FacetGroup label="Catégories" options={categories} selected={active.categories} onToggle={onCategory}/>
  </>;
}

function VogConditions({snapshot}:{snapshot:string}){
  return <div className={styles.conditions}>
    <h2>Vog Protect</h2>
    <dl className={styles.termsGrid}>
      <div><dt>Franco général</dt><dd>150 € HT</dd></div><div><dt>Franco sérum 500 ml et 1 L</dt><dd>199 € HT</dd></div>
    </dl>
    <p>Tarifs indicatifs de l’export fournisseur du {snapshot} et paliers du barème de décembre lorsqu’ils sont renseignés. Les références au conditionnement connu se sélectionnent par colis.</p>
    <p>Commande mixte, exclusive ou exception : port à confirmer.</p>
  </div>;
}

export function OfficineBoutique({sales=false,sheets,pharmacy,expiresLabel,brands,purchaseItems,discoveryItems,vogItems,vogSnapshot}:Props){
  const {cart,selectionLimit,checkout,salesAction,options}=useRestrictedDraft();
  const receipt=salesAction?checkout.receipt:null;
  const [view,setView]=useState<SalesView>(sales&&sheets?.length?"directory":"products");
  const [fromProducts,setFromProducts]=useState(false);
  const [salesTerms,setSalesTerms]=useState<SalesBrand|null>(null);
  const book=useMemo(()=>new Map(sheets?.map(s=>[s.slug,s])),[sheets]);
  const top=useRef<HTMLDivElement>(null);
  const browseRef=useRef<HTMLDivElement>(null);
  const [query,setQuery]=useState("");
  const [active,setActive]=useState<ActiveFacets>({brands:[],categories:[],orderableOnly:false});
  const [limit,setLimit]=useState(INITIAL);
  const [dialog,setDialog]=useState<"cart"|"terms"|"vog-terms"|"filters"|BoutiqueItem|null>(null);
  const [startAtComposition,setStartAtComposition]=useState(false);
  const [termsBrand,setTermsBrand]=useState<PresentationBrand|null>(null);
  const source=useMemo(()=>prepareCatalogue(uniqueCatalogue(purchaseItems,vogItems,discoveryItems)),[purchaseItems,vogItems,discoveryItems]);
  const lookup=useMemo(()=>new Map(source.map(entry=>[entry.item.id,entry.item])),[source]);
  function changeView(next:SalesView,fromList=false){
    setFromProducts(fromList);
    setView(next);
    requestAnimationFrame(()=>{
      const section=top.current??browseRef.current;
      section?.focus({preventScroll:true});
      section?.scrollIntoView({block:"start"});
    });
  }
  function showProducts(brand?:string){
    setActive({brands:brand?[brand]:[],categories:[],orderableOnly:false});
    setQuery("");setLimit(INITIAL);changeView("products");
  }
  const facets=useMemo(()=>refineCatalogue(source,{query,...active}),[query,active,source]);
  const {items:cards}=facets;
  const activeCount=active.brands.length+active.categories.length+Number(active.orderableOnly);
  const termsBySlug=useMemo(()=>new Map(brands.map(b=>[b.slug,b])),[brands]);
  const visibleGroups=useMemo(()=>{
    const groups=new Map<string,{slug:string;label:string;items:BoutiqueItem[]}>();
    for(const item of cards.slice(0,limit)){
      const g=groups.get(item.brandSlug)??{slug:item.brandSlug,label:item.brand,items:[]};
      g.items.push(item);groups.set(g.slug,g);
    }
    return [...groups.values()];
  },[cards,limit]);
  function resetPage(){
    setLimit(INITIAL);
    const anchor=document.getElementById("grille-officine");
    if(anchor&&anchor.getBoundingClientRect().top<72)anchor.scrollIntoView({block:"start"});
  }
  function toggle(kind:"brands"|"categories",id:string){
    setActive(a=>({...a,[kind]:a[kind].includes(id)?a[kind].filter(k=>k!==id):[...a[kind],id]}));
    resetPage();
  }
  function toggleAvailability(){
    setActive(a=>({...a,orderableOnly:!a.orderableOnly}));resetPage();
  }
  function resetFilters(){
    setActive({brands:[],categories:[],orderableOnly:false});resetPage();
  }
  function browseFromCart(){
    setDialog(null);
    if(view!=="products")return;
    requestAnimationFrame(()=>{
      browseRef.current?.focus({preventScroll:true});
      browseRef.current?.scrollIntoView({block:"start"});
    });
  }
  function openTerms(slug:string){
    const sheet=book.get(slug);
    if(sheet){setSalesTerms(sheet);setDialog("terms");return;}
    setSalesTerms(null);
    if(slug==="vog-protect"){setDialog("vog-terms");return;}
    const match=termsBySlug.get(slug);
    if(match){setTermsBrand(match);setDialog("terms");}
  }
  function hasTerms(slug:string){
    const brand=termsBySlug.get(slug);
    return slug==="vog-protect"||!!(brand&&(sales||brand.terms||brand.offers.length||brand.implantation||slug==="bloomster"));
  }
  const filtersProps={brands:facets.brands,categories:facets.categories,orderableCount:facets.orderableCount,active,activeCount,
    onBrand:(id:string)=>toggle("brands",id),onCategory:(id:string)=>toggle("categories",id),onOrderable:toggleAvailability,onReset:resetFilters};
  const chips=[...facets.brands.filter(o=>active.brands.includes(o.id)).map(o=>({key:"brand:"+o.id,name:o.name,remove:()=>toggle("brands",o.id)})),
    ...facets.categories.filter(o=>active.categories.includes(o.id)).map(o=>({key:"category:"+o.id,name:o.name,remove:()=>toggle("categories",o.id)})),
    ...(active.orderableOnly?[{key:"available",name:"Ajoutables au panier",remove:toggleAvailability}]:[])];
  return <main className={styles.main} id="contenu">
    <div className={styles.shell}>
      <header className={styles.masthead}>
        <div><p className={styles.eyebrow}>{sales?"TR1 PHARMA · Catalogue commercial":"Catalogue professionnel"}</p>
          <h1>{sales?"Sélection de ":""}{pharmacy.name}</h1>
          {sales?<p>{countLabel(facets.brands.length,"marque")} · Tarifs HT indicatifs à confirmer par TR1. Ouvrez une fiche marque pour présenter la gamme et ses conditions d’implantation.</p>:
            <p>{pharmacy.city&&pharmacy.city+" · "}Tarifs et conditions de votre officine</p>}
        </div>
        <div className={styles.access}><LockKeyhole size={15} aria-hidden="true"/><div><strong>Accès privé</strong><small>{expiresLabel===null?"Sans date d’expiration":"Jusqu’au "+expiresLabel}</small></div></div>
      </header>
      {sales&&sheets&&<div ref={top} tabIndex={-1} style={{scrollMarginTop:72}}>
        <SalesNav view={view} directory={()=>changeView("directory")} allProducts={()=>showProducts()} onCart={()=>setDialog("cart")}/>
        <div hidden={view!=="directory"}>
          <SalesDirectory sheets={sheets} items={lookup} onOpen={sheet=>changeView(sheet)}/>
        </div>
        {typeof view==="object"&&<SalesSheet sheet={view} items={lookup} directory={()=>changeView("directory")}
          backToProducts={fromProducts?()=>changeView("products"):undefined}
          openItem={item=>{setStartAtComposition(false);setDialog(item);}} openProducts={()=>showProducts(view.slug)}/>}
      </div>}
      {view==="products"&&<div className={styles.layout}>
        <aside className={styles.facetRail} aria-label="Filtres du catalogue"><FiltersPanel {...filtersProps}/></aside>
        <div ref={browseRef} id="grille-officine" className={styles.browse} tabIndex={-1} aria-label="Recherche et références du catalogue">
          <div className={styles.controls}>
            <div className={styles.search}>
              <Search size={19} aria-hidden="true"/><input type="search" aria-label="Chercher un produit, une marque ou un EAN" placeholder="Produit, marque ou EAN" value={query} onChange={e=>{setQuery(e.currentTarget.value);setLimit(INITIAL);}}/>
              {query&&<button type="button" aria-label="Effacer la recherche" onClick={()=>{setQuery("");setLimit(INITIAL);}}><X size={16}/></button>}
            </div>
            <button type="button" className={styles.filterOpen} onClick={()=>setDialog("filters")}><SlidersHorizontal size={16} aria-hidden="true"/> Filtres{activeCount>0&&<b aria-label={countLabel(activeCount,"filtre actif","filtres actifs")}>{activeCount}</b>}</button>
          </div>
          <div id="produits" className={styles.results}>
            <div className={styles.resultsHeader}>
              <h2>Catalogue</h2><p aria-live="polite">{countLabel(cards.length,"référence")}</p>
            </div>
            {chips.length>0&&<div className={styles.chips} aria-label="Filtres actifs">{chips.map(c=><button type="button" key={c.key} onClick={c.remove} aria-label={"Retirer le filtre "+c.name}>{c.name}<X size={13} aria-hidden="true"/></button>)}</div>}
            {!cards.length&&<div className={styles.emptyResults}><Search size={24} aria-hidden="true"/><p>Aucun produit ne correspond à la recherche et aux filtres.</p>
              <button type="button" className={styles.textButton} onClick={()=>{setQuery("");resetFilters();}}>Réinitialiser la recherche</button>
            </div>}
            {visibleGroups.map(g=><section className={styles.group} key={g.slug}>
              <div className={styles.groupHeading+(sales?" "+styles.salesGroup:"")}><div className={styles.brandHeading}><h3>{g.label}</h3><BrandBadges slug={g.slug} compact/></div>
                {book.has(g.slug)&&<button type="button" className={styles.textButton} onClick={()=>changeView(book.get(g.slug)!,true)} aria-label={"Fiche marque · "+g.label}>Fiche marque <ChevronRight size={15}/></button>}
                {hasTerms(g.slug)&&<button type="button" className={styles.textButton} onClick={()=>openTerms(g.slug)} aria-label={"Conditions de "+g.label}>Conditions <ChevronRight size={15}/></button>}</div>
              {sales&&book.has(g.slug)&&<p className={styles.brandOffer}>{g.slug==="vk-swiss"&&options.reorderBrands?.includes(g.slug)?"Réassort · Par 6 unités par référence, sans offre d’implantation.":book.get(g.slug)?.opening}</p>}
              {sales&&!book.has(g.slug)&&["mel-uniq","mayilor","abib","anua","arencia","celimax","round-lab","skin1004","sungboon-editor"].includes(g.slug)&&<p className={styles.brandOffer}>Sur demande · Conditions et disponibilité à confirmer par TR1.</p>}
              {!book.has(g.slug)&&g.slug==="vk-swiss"&&<p className={styles.brandOffer}><strong>Implantation : 24 unités panachées minimum.</strong> 12 par référence sur les 6, et 6 unités offertes.</p>}
              {!book.has(g.slug)&&g.slug==="bloomster"&&<p className={styles.brandOffer}><strong>6 + 1 ou 12 + 3</strong> par référence au barème confirmé.</p>}
              <div className={styles.grid}>{g.items.map(item=><ItemCard key={item.id} item={item} onDetails={composition=>{setStartAtComposition(Boolean(composition));setDialog(item);}}/>)}</div>
            </section>)}
            {cards.length>limit&&<button type="button" className={styles.more} onClick={()=>setLimit(n=>n+BATCH)}>Afficher plus de références <Plus size={16} aria-hidden="true"/></button>}
          </div>
        </div>
        <MiniCart onOpen={()=>setDialog("cart")}/>
      </div>}
      <footer className={styles.foot}>{sales?"Les commandes sont soumises à TR1 PHARMA pour validation avant transmission aux marques.":"Prix et conditions à confirmer auprès de TR1 PHARMA. Votre sélection reste un brouillon."}</footer>
    </div>
    <div className={styles.mobileBar}><button type="button" onClick={()=>setDialog("cart")} disabled={!cart.references&&!receipt}><ShoppingBag size={20} aria-hidden="true"/>
      {receipt?<><span>Voir le bon</span><strong>{receipt.reference}</strong></>:<><span>Mon panier <small>{countLabel(cart.references,"référence")}</small></span><strong>{cash(cart.amount)} HT</strong></>}<ChevronRight size={18} aria-hidden="true"/></button></div>
    {selectionLimit&&!dialog&&<p role="status" className={styles.limitNotice}>Limite de 100 références atteinte. Retirez une ligne du panier avant un nouvel ajout.</p>}
    {dialog==="cart"&&<Dialog label={sales?"Bon de commande":"Votre sélection officine"} wide onClose={()=>setDialog(null)}><RestrictedDraftSummary onBrowse={browseFromCart}/></Dialog>}
    {dialog==="terms"&&salesTerms&&<Dialog label={salesTerms.name} onClose={()=>setDialog(null)}><SalesTerms sheet={salesTerms}/></Dialog>}
    {dialog==="terms"&&!salesTerms&&termsBrand&&<Dialog label="Conditions commerciales" onClose={()=>setDialog(null)}><BrandTerms brand={termsBrand} sales={sales}/></Dialog>}
    {dialog==="vog-terms"&&<Dialog label="Conditions commerciales" onClose={()=>setDialog(null)}><VogConditions snapshot={vogSnapshot}/></Dialog>}
    {dialog==="filters"&&<Dialog label="Filtres du catalogue" onClose={()=>setDialog(null)}>
      <FiltersPanel {...filtersProps}/>
      <div className={styles.facetFooter}><button type="button" className={styles.darkButton} onClick={()=>setDialog(null)}>Voir {countLabel(cards.length,"référence")}</button></div>
    </Dialog>}
    {dialog&&typeof dialog==="object"&&<Dialog label="Fiche produit" startAtComposition={startAtComposition} onClose={()=>setDialog(null)}><ItemDetails item={dialog}/></Dialog>}
  </main>;
}
