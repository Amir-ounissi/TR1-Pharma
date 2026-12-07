"use client";
import {useMemo,useState} from "react";
import Link from "next/link";
import {ArrowRight,Search} from "lucide-react";
import {ProductImage} from "../product-image";
import styles from "../catalogue-design.module.css";
import type {VogProduct} from "./catalogue-data";

type Item=Pick<VogProduct,"ref"|"name"|"ean"|"family"|"category"|"photo"|"price"|"pcb"|"slug">;
const text=(name:string)=>name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
const euros=new Intl.NumberFormat("fr-FR",{style:"currency",currency:"EUR"});

export function VogGrid({products,families}:{products:Item[];families:string[]}){
 const [query,setQuery]=useState(""), [family,setFamily]=useState(""), [limit,setLimit]=useState(24);
 const indexed=useMemo(()=>products.map(item=>({item,search:text([item.name,item.ean,item.ref,item.category,item.family].join(" "))})),[products]);
 const results=useMemo(()=>{
  const words=text(query).trim().split(/\s+/).filter(Boolean);
  return indexed.filter(({item,search})=>(!family||item.family===family)&&words.every(word=>search.includes(word))).map(({item})=>item);
 },[indexed,family,query]);
 const reset=()=>{setQuery("");setFamily("");setLimit(24)};
 return <>
  <div className="mb-5 rounded-2xl border border-[var(--catalogue-line)] bg-white p-3 sm:p-4">
   <div className="grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
    <label className="grid min-w-0 gap-1 text-sm font-bold text-[var(--catalogue-ink)]">Rechercher chez Vog Protect
     <span className="flex items-center gap-2 rounded-lg border border-[var(--catalogue-control)] px-3"><Search size={17} className="shrink-0" aria-hidden="true"/><input type="search" value={query} onChange={e=>{setQuery(e.currentTarget.value);setLimit(24)}} placeholder="Nom, référence ou code-barres" className="h-11 min-w-0 flex-1 bg-transparent text-base font-normal"/></span>
    </label>
    <label className="grid min-w-0 gap-1 text-sm font-bold text-[var(--catalogue-ink)]">Rayon
     <select value={family} onChange={e=>{setFamily(e.currentTarget.value);setLimit(24)}} className="h-11 min-w-0 rounded-lg border border-[var(--catalogue-control)] bg-white px-2 text-base font-normal"><option value="">Tous les rayons</option>{families.map(f=><option key={f}>{f}</option>)}</select>
    </label>
   </div>
   <div className="mt-2 flex items-center justify-between gap-2 text-xs text-[var(--catalogue-muted)]">
    <span aria-live="polite">{results.length} {results.length===1?"référence":"références"}</span>
    {(query||family)&&<button type="button" className="inline-flex min-h-11 items-center font-bold underline" onClick={reset}>Effacer les filtres</button>}
   </div>
  </div>
  {results.length===0?<p className="rounded-xl border border-[var(--catalogue-line)] bg-white p-4 text-sm">Aucun produit trouvé. Essayez un autre mot ou changez de rayon.</p>:<div className={styles.shopProductGrid}>
   {results.slice(0,limit).map(item=>{
    const href="/vitrine/vog-protect/produits/"+encodeURIComponent(item.slug);
    return <article className={styles.shopProduct} key={item.ref}>
     <Link href={href} className={styles.shopPhotoLink} aria-label={"Voir "+item.name}><ProductImage src={item.photo} name={item.name} brand="Vog Protect" className={styles.shopPhotoImage}/></Link>
     <div className={styles.shopProductBody}>
      <p className={styles.shopCardEyebrow}>{item.category==="Accueil"?"Fournitures":item.category}</p>
      <h3 className={styles.shopProductName}><Link href={href} title={item.name}>{item.name}</Link></h3>
      <p className={styles.shopProductFormat}>Réf. {item.ref}</p>
      <div className={styles.shopCardPrice}>
       {item.price!==null?<div className={styles.shopRetail}><strong>{euros.format(item.price/100)} <small>HT</small></strong><span>Tarif catalogue fournisseur</span></div>:<p className="text-xs text-[var(--catalogue-muted)]">Tarif à confirmer</p>}
      </div>
      <div className={styles.shopProductAction}><Link href={href} className={styles.shopCardCta}>Voir la fiche <ArrowRight size={14} className="ml-1 shrink-0" aria-hidden="true"/></Link></div>
     </div>
    </article>
   })}
  </div>}
  {results.length>limit&&<button type="button" className={styles.category+" mx-auto mt-6 flex w-fit"} onClick={()=>setLimit(n=>n+24)}>Voir plus de produits</button>}
 </>;
}
