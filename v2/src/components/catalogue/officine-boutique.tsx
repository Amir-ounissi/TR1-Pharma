"use client";

import {useEffect,useMemo,useRef,useState,type ReactNode} from "react";
import {ArrowRight,ChevronDown,ChevronRight,ClipboardList,ExternalLink,LockKeyhole,Minus,Plus,Search,ShoppingBag,TrendingUp,Truck,X} from "lucide-react";
import {ProductImage} from "@/app/(public)/vitrine/product-image";
import {cartCents,cartLine,neighbourQuantity,priceChoices,type OfficineProduct} from "@/lib/catalogue/officine-cart";
import {RestrictedDraftSummary,useRestrictedDraft} from "./restricted-draft-cart";
import type {CompositionView} from "@/lib/catalogue/product-composition";
import type {PresentationBrand} from "./restricted-commercial-presentation";
import styles from "./officine-boutique.module.css";

export type BoutiqueItem={
  id:string;brandSlug:string;brand:string;name:string;format?:string|null;ean:string|null;image:string|null;
  category?:string|null;description?:string|null;composition?:CompositionView|null;cartProduct:OfficineProduct|null;vogPrice?:number|null;
};
type Shelf="achats"|"decouvrir"|"vog";
type Props={
  pharmacy:{name:string;city:string|null};expiresLabel:string;brands:PresentationBrand[];
  purchaseItems:BoutiqueItem[];discoveryItems:BoutiqueItem[];discoveryBrands:{slug:string;name:string}[];
  vogItems:BoutiqueItem[];vogSnapshot:string;
};
const euro=new Intl.NumberFormat("fr-FR",{style:"currency",currency:"EUR"});
const date=new Intl.DateTimeFormat("fr-FR",{dateStyle:"medium",timeZone:"Europe/Paris"});
const cash=(cents:number)=>euro.format(cents/100);
const ht=(value:Parameters<typeof cartCents>[0])=>{const amount=cartCents(value);return amount===null?null:cash(amount)+" HT";};
const normalize=(value:string)=>value.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu,"").replace(/[^a-z0-9]+/g," ").trim();
const countLabel=(n:number,singular:string,plural=singular+"s")=>n+" "+(n===1?singular:plural);
const korean=new Set(["beauty-of-joseon","biodance","cosrx","dr-althea","medicube"]);
const BATCH=24;
const initialLimit=(shelf:Shelf)=>shelf==="achats"?96:BATCH;

function BrandServices({slug}:{slug:string}){
  if(slug==="vog-protect")return null;
  return <p className={styles.brandServices}><span>Animation et formation possibles</span><small>Selon les conditions d’implantation</small></p>;
}

function ItemPrice({item}:{item:BoutiqueItem}){
  const {selection}=useRestrictedDraft();
  const product=item.cartProduct;
  if(!product){
    const vog=ht(item.vogPrice);
    return <p className={styles.price}>{vog?<>{vog} <small>/ unité · barème</small></>:<small>{korean.has(item.brandSlug)?"Conditions non partagées":"Tarif à confirmer"}</small>}</p>;
  }
  const qty=selection[product.id]||0;
  const levels=priceChoices(product);
  const unit=(qty?cartLine(product,qty).unit:levels[0]?.unit)??null;
  return <p className={styles.price}>{unit===null?"Tarif à confirmer":<>{cash(unit)} <small>HT / unité</small></>}</p>;
}

function ItemQuantity({product}:{product:OfficineProduct}){
  const {selection,set}=useRestrictedDraft();
  const levels=priceChoices(product);
  const qty=selection[product.id]??0;
  const min=levels[0]?.qty;
  if(!min)return null;
  if(!qty)return <button type="button" className={styles.add} onClick={()=>set(product.id,min)} aria-label={"Ajouter "+countLabel(min,"unité")+" de "+product.name}>
    <Plus size={16} aria-hidden="true"/><span>Ajouter{min>1?" · "+min+" u.":""}</span>
  </button>;
  const prev=neighbourQuantity(product,qty,-1), next=neighbourQuantity(product,qty,1);
  return <div className={styles.stepper} aria-label={"Quantité de "+product.name}>
    <button type="button" onClick={()=>set(product.id,prev)} aria-label={"Diminuer "+product.name}><Minus size={16} aria-hidden="true"/></button>
    <output aria-label="Quantité sélectionnée">{qty} u.</output>
    <button type="button" disabled={next===qty} onClick={()=>set(product.id,next)} aria-label={"Augmenter "+product.name}><Plus size={16} aria-hidden="true"/></button>
  </div>;
}

function ProductMentions({item,compact=false}:{item:BoutiqueItem;compact?:boolean}) {
  const mentions=item.composition?.mentions??[];
  if(!mentions.length)return null;
  return <ul aria-label="Mentions de la marque" className={styles.mentions}>{(compact?mentions.slice(0,1):mentions).map(m=>
    <li className={m.startsWith("Contient")?styles.allergen:undefined} key={m}>{m}</li>)}</ul>;
}

function ItemCard({item,onDetails}:{item:BoutiqueItem;onDetails:(composition?:boolean)=>void}){
  const product=item.cartProduct, levels=product?priceChoices(product):[];
  return <article className={styles.card}>
    <button type="button" className={styles.media} onClick={()=>onDetails()} aria-label={"Voir la fiche de "+item.name}>
      <ProductImage src={item.image} name={item.name} brand={item.brand} compact className={styles.productImage}/>
    </button>
    <div className={styles.cardBody}>
      <span className={styles.cardBrand}>{item.brand}</span>
      <h3><button type="button" onClick={()=>onDetails()}>{item.name}</button></h3>
      <p className={styles.format}>{item.format||item.category||"\u00a0"}</p>
      <ProductMentions item={item} compact/>
      <div className={styles.cardBottom}>
        <ItemPrice item={item}/>
        {product?<><p className={styles.orderHint}>{countLabel(levels[0]?.qty??product.min_qty,"unité")} min.{levels.length>1&&<> · <button type="button" onClick={()=>onDetails()}>Paliers</button></>}</p><ItemQuantity product={product}/></>
          :<button type="button" className={styles.secondary} onClick={()=>onDetails()}>Voir la fiche <ChevronRight size={14} aria-hidden="true"/></button>}
        {item.composition&&(item.composition.ingredients||item.composition.actives)&&<button type="button" className={styles.compositionLink} onClick={()=>onDetails(true)} aria-label={"Composition : "+item.name}><ClipboardList size={14} aria-hidden="true"/>Composition</button>}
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
  const composition=item.composition;
  return <section tabIndex={-1} data-product-composition className={styles.compositionPanel} aria-labelledby="titre-composition">
    <h3 id="titre-composition">Composition</h3>
    <ProductMentions item={item}/>
    {composition?.actives&&<div><h4>Actifs / ingrédients principaux</h4><p>{composition.actives}</p></div>}
    {composition?.ingredients?
      <div><h4>Liste des ingrédients{item.brandSlug==="mayilor"||item.brandSlug==="mel-uniq"||korean.has(item.brandSlug)?" / INCI":""}</h4><p>{composition.ingredients}</p></div>:
      <p className={styles.compositionNote}>{composition?.actives?"Liste complète non renseignée dans le catalogue.":"Composition non renseignée dans le catalogue."}</p>}
    {composition?.source&&<a href={composition.source} target="_blank" rel="noopener noreferrer">Source marque <ExternalLink size={13} aria-hidden="true"/></a>}
    <p className={styles.compositionNote}>Vérifiez la liste sur l’emballage de la référence.</p>
  </section>;
}

function ItemDetails({item}:{item:BoutiqueItem}){
  const {set,selection}=useRestrictedDraft();
  const p=item.cartProduct;
  const levels=p?priceChoices(p):[];
  return <div className={styles.detail}>
    <div className={styles.detailImage}><ProductImage src={item.image} name={item.name} brand={item.brand} compact className={styles.productImage}/></div>
    <div>
      <p className={styles.cardBrand}>{item.brand}</p><h2>{item.name}</h2>
      <p className={styles.format}>{[item.format,item.category,item.ean?"EAN "+item.ean:null].filter(Boolean).join(" · ")}</p>
      <ItemPrice item={item}/>
      <CompositionPanel item={item}/>
      {item.description&&item.description!==item.composition?.actives&&<details className={styles.productDescription}><summary>Présentation du produit</summary><p className={styles.description}>{item.description}</p></details>}
      {p?<div className={styles.detailOrder}><ItemQuantity product={p}/>
        <p className={styles.orderHint}>Minimum : {countLabel(levels[0]?.qty??p.min_qty,"unité")}{p.qty_step>1&&!p.exact?" · par "+p.qty_step+" unités":""}</p>
        {p.retail_ttc!=null&&Number(p.retail_ttc)>0&&<p className={styles.orderHint}>Prix de vente conseillé : {euro.format(Number(p.retail_ttc))} TTC</p>}
        {levels.length>1&&<div className={styles.tierList}>
          <p>Choisir un palier</p>
          {levels.map(level=><button type="button" key={level.qty} aria-pressed={selection[p.id]===level.qty} onClick={()=>set(p.id,level.qty)}><span><strong>{countLabel(level.qty,"unité")}</strong>{level.free>0&&" + "+countLabel(level.free,"offerte")}</span><span>{cash(level.unit)} HT / unité</span></button>)}
        </div>}
      </div>:<p className={styles.description}>{item.vogPrice!=null?"Conditionnement non renseigné : vérifiez-le auprès de TR1 PHARMA avant de sélectionner cette référence.":korean.has(item.brandSlug)?"Cette référence est consultable sans les conditions commerciales.":"Conditions à confirmer auprès de votre contact TR1 PHARMA."}</p>}
    </div>
  </div>;
}

function BrandTerms({brand}:{brand:PresentationBrand}){
  const t=brand.terms;
  const fields=[
    ["Minimum de commande",ht(t?.minimum_order_ht)],
    ["Quantité minimale",t?.minimum_order_units==null?null:countLabel(t.minimum_order_units,"unité")],
    ["Franco",ht(t?.free_shipping_from_ht)],
    ["Frais de port",ht(t?.shipping_fee_ht)],
  ].filter((field):field is [string,string]=>field[1]!==null);
  return <div className={styles.conditions}>
    <h2>{brand.name}</h2>
    <div className={styles.termsServices}><BrandServices slug={brand.slug}/></div>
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
    {fields.length===0&&!brand.offers.length&&!brand.implantation&&brand.slug!=="bloomster"&&<p>Informations à confirmer auprès de TR1 PHARMA.</p>}
    {brand.offers.length>0&&<p className={styles.orderHint}>Les autres packs d’implantation ne sont pas ajoutés automatiquement au panier.</p>}
  </div>;
}

function MiniCart({onOpen}:{onOpen:()=>void}){
  const {cart}=useRestrictedDraft();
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
    <button type="button" className={styles.darkButton} onClick={onOpen} disabled={!cart.references}>Voir mon panier <ArrowRight size={16} aria-hidden="true"/></button>
    <p className={styles.cartNote}>Pas de paiement ni d’envoi automatique.</p>
  </aside>;
}

export function OfficineBoutique({pharmacy,expiresLabel,brands,purchaseItems,discoveryItems,discoveryBrands,vogItems,vogSnapshot}:Props){
  const {cart}=useRestrictedDraft();
  const [shelf,setShelf]=useState<Shelf>(purchaseItems.length?"achats":discoveryItems.length?"decouvrir":"vog");
  const [query,setQuery]=useState("");
  const [filter,setFilter]=useState("");
  const [limit,setLimit]=useState(()=>initialLimit(shelf));
  const [dialog,setDialog]=useState<"cart"|"terms"|BoutiqueItem|null>(null);
  const [startAtComposition,setStartAtComposition]=useState(false);
  const browserTop=useRef<HTMLDivElement>(null);
  const source=shelf==="achats"?purchaseItems:shelf==="decouvrir"?discoveryItems:vogItems;
  const vocab=useMemo(()=>{
    if(shelf==="vog")return [...new Set(vogItems.map(p=>p.category).filter((p):p is string=>!!p))].sort((a,b)=>a.localeCompare(b,"fr")).map(name=>({slug:name,name}));
    return (shelf==="achats"?brands:discoveryBrands).map(({slug,name})=>({slug,name}));
  },[shelf,vogItems,brands,discoveryBrands]);
  const cards=useMemo(()=>{
    const words=normalize(query).split(" ").filter(Boolean);
    return source.filter(item=>{
      if(filter&&(shelf==="vog"?item.category:item.brandSlug)!==filter)return false;
      const terms=normalize([item.name,item.brand,item.ean,item.format,item.category].join(" "));
      return words.every(w=>terms.includes(w));
    });
  },[query,filter,source,shelf]);
  const commercialBrand=shelf==="achats"?brands.find(b=>b.slug===filter):undefined;
  const selectedBrand=shelf==="vog"?undefined:vocab.find(b=>b.slug===filter);
  const visibleItems=cards.slice(0,limit);
  const visibleGroups=shelf==="vog"
    ?[{slug:"vog-protect",label:"Vog Protect",items:visibleItems,conditions:false}]
    :vocab.map(b=>({slug:b.slug,label:b.name,items:visibleItems.filter(p=>p.brandSlug===b.slug),conditions:shelf==="achats"}));
  const [termsBrand,setTermsBrand]=useState<PresentationBrand|null>(null);
  function openTerms(name:string){
    const match=brands.find(b=>b.name===name);
    if(match){setTermsBrand(match);setDialog("terms");}
  }
  function changeShelf(next:Shelf){
    setShelf(next);setFilter("");setLimit(initialLimit(next));
    const anchor=browserTop.current;
    if(anchor&&anchor.getBoundingClientRect().top<80)anchor.scrollIntoView({block:"start"});
  }
  const shopHeading=shelf==="achats"?"Faire ma sélection":shelf==="decouvrir"?"Découvrir les gammes":"Catalogue Vog Protect";
  return <main className={styles.main} id="contenu">
    <div className={styles.shell}>
      <header className={styles.masthead}>
        <div><p className={styles.eyebrow}>Catalogue professionnel</p>
          <h1>{pharmacy.name}</h1>
          <p>{pharmacy.city&&pharmacy.city+" · "}Tarifs et conditions de votre officine</p>
        </div>
        <div className={styles.access}><LockKeyhole size={15} aria-hidden="true"/><div><strong>Accès privé</strong><small>Jusqu’au {expiresLabel}</small></div></div>
      </header>
      <div className={styles.layout}>
        <div ref={browserTop} className={styles.browse}>
          <div className={styles.controls}>
            <nav aria-label="Rayons de l’officine" className={styles.shelves}>
              <button type="button" aria-pressed={shelf==="achats"} onClick={()=>changeShelf("achats")}>Mes achats</button>
              {(discoveryItems.length>0||discoveryBrands.length>0)&&<button type="button" aria-pressed={shelf==="decouvrir"} onClick={()=>changeShelf("decouvrir")}>À découvrir</button>}
              {vogItems.length>0&&<button type="button" aria-pressed={shelf==="vog"} onClick={()=>changeShelf("vog")}>Vog Protect</button>}
            </nav>
            <div className={styles.filters}>
              <div className={styles.search}>
                <Search size={19} aria-hidden="true"/><input type="search" aria-label="Chercher un produit, une marque ou un EAN" placeholder="Produit, marque ou EAN" value={query} onChange={e=>{setQuery(e.currentTarget.value);setLimit(initialLimit(shelf));}}/>
                {query&&<button type="button" aria-label="Effacer la recherche" onClick={()=>{setQuery("");setLimit(initialLimit(shelf));}}><X size={16}/></button>}
              </div>
              <label className={styles.select}>
                <span className="sr-only">{shelf==="vog"?"Famille de produit":"Marque"}</span>
                <select value={filter} onChange={e=>{setFilter(e.currentTarget.value);setLimit(initialLimit(shelf));}}>
                  <option value="">{shelf==="vog"?"Familles":"Marques"}</option>
                  {vocab.map(v=><option key={v.slug} value={v.slug}>{v.name}</option>)}
                </select>
                <ChevronDown size={16} aria-hidden="true"/>
              </label>
            </div>
          </div>
          <div id="produits" className={styles.results}>
            <div className={styles.resultsHeader}><div><h2>{shopHeading}</h2><p aria-live="polite">{countLabel(cards.length,"référence")}</p></div>
              {commercialBrand&&<button type="button" className={styles.textButton} onClick={()=>openTerms(commercialBrand.name)}>Conditions de la marque <ChevronRight size={15}/></button>}
            </div>
            {selectedBrand&&!cards.length&&<div className={styles.groupHeading}><div className={styles.brandHeading}><h3>{selectedBrand.name}</h3><BrandServices slug={selectedBrand.slug}/></div></div>}
            {shelf==="decouvrir"&&<p className={styles.shelfNote}>Les gammes sans tarif partagé, dont les cosmétiques coréens, sont en consultation uniquement.</p>}
            {shelf==="vog"&&<details className={styles.vogNote}><summary>Barème fournisseur indicatif · Conditions Vog Protect</summary>
              <p>Tarifs indicatifs de l’export fournisseur du {vogSnapshot} et des paliers du barème de décembre lorsqu’ils sont renseignés. Les références au conditionnement connu se sélectionnent par colis. Franco général à 150 € HT, hors commande exclusive ; 199 € HT pour le sérum physiologique 500 ml et 1 L. Demandes mixtes ou exceptions : port à confirmer.</p></details>}
            {!cards.length&&<div className={styles.emptyResults}><Search size={24} aria-hidden="true"/><p>{query?"Aucun résultat dans ce rayon.":"Aucune référence disponible dans cette sélection."}</p>
              {query||filter?<button type="button" className={styles.textButton} onClick={()=>{setQuery("");setFilter("");setLimit(initialLimit(shelf));}}>Réinitialiser les filtres</button>:null}
            </div>}
            {visibleGroups.filter(g=>g.items.length).map(g=><section className={styles.group} key={g.slug}>
              <div className={styles.groupHeading}><div className={styles.brandHeading}><h3>{g.label}</h3><BrandServices slug={g.slug}/></div>
                {g.conditions&&!commercialBrand&&<button type="button" className={styles.textButton} onClick={()=>openTerms(g.label)}>Conditions <ChevronRight size={15}/></button>}</div>
              {g.slug==="vk-swiss"&&<p className={styles.brandOffer}><strong>Implantation : 24 unités panachées minimum.</strong> 12 par référence sur les 6, et 6 unités offertes.</p>}
              {g.slug==="bloomster"&&<p className={styles.brandOffer}><strong>6 + 1 ou 12 + 3</strong> par référence au barème confirmé.</p>}
              <div className={styles.grid}>{g.items.map(item=><ItemCard key={item.id} item={item} onDetails={composition=>{setStartAtComposition(Boolean(composition));setDialog(item);}}/>)}</div>
            </section>)}
            {cards.length>limit&&<button type="button" className={styles.more} onClick={()=>setLimit(n=>n+BATCH)}>Afficher plus de références <Plus size={16} aria-hidden="true"/></button>}
          </div>
        </div>
        <MiniCart onOpen={()=>setDialog("cart")}/>
      </div>
      <footer className={styles.foot}>Prix et conditions à confirmer auprès de TR1 PHARMA. Votre sélection reste un brouillon.</footer>
    </div>
    <div className={styles.mobileBar}><button type="button" onClick={()=>setDialog("cart")} disabled={!cart.references}><ShoppingBag size={20} aria-hidden="true"/>
      <span>Mon panier <small>{countLabel(cart.references,"référence")}</small></span><strong>{cash(cart.amount)} HT</strong><ChevronRight size={18} aria-hidden="true"/></button></div>
    {dialog==="cart"&&<Dialog label="Votre sélection officine" wide onClose={()=>setDialog(null)}><RestrictedDraftSummary/></Dialog>}
    {dialog==="terms"&&termsBrand&&<Dialog label="Conditions commerciales" onClose={()=>setDialog(null)}><BrandTerms brand={termsBrand}/></Dialog>}
    {dialog&&typeof dialog==="object"&&<Dialog label="Fiche produit" startAtComposition={startAtComposition} onClose={()=>setDialog(null)}><ItemDetails item={dialog}/></Dialog>}
  </main>;
}
