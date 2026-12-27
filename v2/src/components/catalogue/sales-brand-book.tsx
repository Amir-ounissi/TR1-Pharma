"use client";
import {useState} from "react";
import {ArrowLeft,ArrowRight,ChevronRight,LayoutGrid,List,Search,ShoppingBag,Truck} from "lucide-react";
import {BrandHero} from "@/app/(public)/vitrine/brand-visuals";
import {ProductImage} from "@/app/(public)/vitrine/product-image";
import type {SalesBrand} from "@/lib/catalogue/sales-brand-book.server";
import {BrandBadges,BrandBenefitNote} from "./brand-benefits";
import {useRestrictedDraft} from "./restricted-draft-cart";
import type {BoutiqueItem} from "./officine-boutique";
import ui from "./sales-brand-book.module.css";

type Lookup=Map<string,BoutiqueItem>;
export type SalesView="directory"|"products"|SalesBrand;
const simplify=(s:string)=>s.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu,"").replace(/[^a-z0-9]/g,"");
const shortCount=(n:number)=>n+(n===1?" référence":" références");
const sample=(sheet:SalesBrand,items:Lookup)=>sheet.featured.map(id=>items.get(id))
  .filter((p):p is BoutiqueItem=>!!p&&p.brandSlug===sheet.slug);

function Photo({sheet,items,priority=false}:{sheet:SalesBrand;items:Lookup;priority?:boolean}){
  if(sheet.slug==="vog-protect"||sheet.slug==="noto"){
    return <span className={ui.pair}>{sample(sheet,items).map(p=>
      <ProductImage key={p.id} productId={p.id} src={p.image} compact name={p.name}/>)}</span>;
  }
  return <BrandHero slug={sheet.slug} name={sheet.name} priority={priority}/>;
}

export function SalesNav({view,directory,allProducts,onCart}:{view:SalesView;directory:()=>void;allProducts:()=>void;onCart:()=>void}){
  const {cart,checkout}=useRestrictedDraft();
  const amount=new Intl.NumberFormat("fr-FR",{style:"currency",currency:"EUR"}).format(cart.amount/100);
  return <nav className={ui.nav} aria-label="Navigation du catalogue">
    <button type="button" aria-current={view!=="products"?"page":undefined} onClick={directory}><LayoutGrid size={16}/>Marques</button>
    <button type="button" aria-current={view==="products"?"page":undefined} onClick={allProducts}><List size={17}/>Tous les produits</button>
    <button type="button" className={ui.cart} disabled={!cart.references&&!checkout.receipt} onClick={onCart}>
      <ShoppingBag size={16}/>{checkout.receipt?"Voir le bon":cart.references?"Panier · "+amount+" HT":"Panier vide"}
    </button>
  </nav>;
}

export function SalesDirectory({sheets,items,onOpen}:{sheets:SalesBrand[];items:Lookup;onOpen:(s:SalesBrand)=>void}){
  const [family,setFamily]=useState(""),[query,setQuery]=useState("");
  const families=[...new Set(sheets.map(s=>s.family))];
  const visible=sheets.filter(s=>(!family||family===s.family)&&simplify([s.name,s.slug,s.headline,s.family].join(" ")).includes(simplify(query)));
  return <section aria-label="Fiches marques">
    <div className={ui.filters}>
      <label className={ui.search}><Search size={18}/><input aria-label="Rechercher une marque" type="search" placeholder="Rechercher une marque" value={query} onChange={e=>setQuery(e.currentTarget.value)}/></label>
      <div className={ui.families}>{["",...families].map(f=><button type="button" key={f} aria-pressed={f===family} onClick={()=>setFamily(f)}>{f||"Toutes"}</button>)}</div>
    </div>
    <div className={ui.directory}>
      {visible.map((sheet,i)=><button type="button" key={sheet.slug} className={ui.tile}
        aria-label={"Fiche marque · "+sheet.name} onClick={()=>onOpen(sheet)}>
        <span className={ui.cover}><Photo sheet={sheet} items={items} priority={i<3}/></span>
        <span className={ui.copy}>
          <span className={ui.line}><strong>{sheet.name}</strong><ChevronRight size={19}/></span>
          <span className={ui.headline}>{sheet.headline}</span>
          <BrandBadges slug={sheet.slug} compact/>
          <span className={ui.preview}>{sheet.opening}</span>
          <span className={ui.line}><span>Fiche marque</span><small>{shortCount(sheet.count)}</small></span>
        </span>
      </button>)}
    </div>
    {!visible.length&&<p className={ui.empty}>Aucune marque trouvée. <button type="button" onClick={()=>{setFamily("");setQuery("");}}>Afficher toutes les marques</button></p>}
  </section>;
}

export function SalesTerms({sheet}:{sheet:SalesBrand}){
  return <section className={ui.terms} aria-label={"Conditions d’implantation de "+sheet.name}>
    <h3>Conditions d’implantation</h3>
    <strong>{sheet.opening}</strong>
    <p>{sheet.details}</p>
    <div className={ui.delivery}><Truck size={18} aria-hidden="true"/><p>{sheet.delivery}</p></div>
    <BrandBadges slug={sheet.slug}/><BrandBenefitNote slug={sheet.slug}/>
  </section>;
}

export function SalesSheet({sheet,items,directory,openProducts,openItem,backToProducts}:{
  sheet:SalesBrand;items:Lookup;directory:()=>void;openProducts:()=>void;openItem:(p:BoutiqueItem)=>void;backToProducts?:()=>void;
}){
  const picks=sample(sheet,items);
  const {setOrderMode,brands}=useRestrictedDraft();
  const vk=brands.some(b=>b.slug===sheet.slug&&b.implantation);
  return <article className={ui.sheet} aria-label={"Fiche marque · "+sheet.name}>
    <button type="button" className={ui.back} onClick={backToProducts??directory}><ArrowLeft size={17}/>{backToProducts?"Retour aux résultats":"Toutes les marques"}</button>
    <div className={ui.split}>
      <div>
        <div className={ui.hero}><Photo sheet={sheet} items={items} priority/></div>
        <div className={ui.story}>
          <span className={ui.label}>{sheet.family} · {shortCount(sheet.count)}</span>
          <h2>{sheet.name}</h2><h3>{sheet.headline}</h3>
          <p>{sheet.story}</p>
          <p><b>En rayon</b> {sheet.advice}</p>
        </div>
      </div>
      <div>
        <SalesTerms sheet={sheet}/>
        <div className={ui.actions}>
          <button type="button" onClick={()=>{if(vk)setOrderMode(sheet.slug,false);openProducts();}}>{vk?"Préparer l’implantation":"Voir les "+shortCount(sheet.count)}<ArrowRight size={18}/></button>
          {vk&&<button type="button" onClick={()=>{setOrderMode(sheet.slug,true);openProducts();}}>Réassort</button>}
        </div>
        {picks.length>0&&<section className={ui.selection}><h3>À présenter en officine</h3>
          {picks.map(p=><button type="button" key={p.id} onClick={()=>openItem(p)}>
            <ProductImage src={p.image} name={p.name} productId={p.id} compact/>
            <span>{p.name}{p.format&&<small>{p.format}</small>}</span><ChevronRight size={16}/>
          </button>)}
        </section>}
      </div>
    </div>
  </article>;
}
