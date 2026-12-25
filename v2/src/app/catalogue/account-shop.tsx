"use client";
import {BrandBadges,BrandBenefitNote} from "@/components/catalogue/brand-benefits";
import {useEffect,useMemo,useRef,useState,type ReactNode} from "react";
import Link from "next/link";
import {Heart,Search,ShoppingBag,X,ArrowRight,Truck,ChevronRight} from "lucide-react";
import {ProductImage} from "@/app/(public)/vitrine/product-image";
import {BrandHero} from "@/app/(public)/vitrine/brand-visuals";
import {useFavorites} from "@/app/(public)/vitrine/shop-storage";
import {catalogueUniverses,catalogueUniverseFor} from "@/app/(public)/vitrine/catalogue-universes";
import {searchTerms} from "@/app/(public)/vitrine/storefront-products";
import {guides} from "@/lib/catalogue/buyer-guides";
import {OfficineQuantity} from "@/components/catalogue/officine-quantity";
import {summary,validQty,euros,type Item,type Inventory,type RequestKind} from "@/lib/catalogue/account-cart";
import {type CartQuantities} from "@/lib/catalogue/officine-cart";
import {sendQuote} from "./account-action";
import s from "./account.module.css";
import ui from "@/components/catalogue/officine-boutique.module.css";

function Sheet({title,close,children}:{title:string;close:()=>void;children:ReactNode}){
 const ref=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const el=ref.current!;el.showModal();return ()=>el.close()},[]);
 return <dialog ref={ref} aria-label={title} className={s.sheet} onCancel={e=>{e.preventDefault();close()}}>
  <header><h2>{title}</h2><button aria-label="Fermer" onClick={close}><X size={21}/></button></header>
  <div className={s.inner}>{children}</div>
 </dialog>;
}
const heading=(i:Item)=>[i.format,i.ean?"EAN "+i.ean:null].filter(Boolean).join(" · ");
function Retail({item}:{item:Item}){
 if(!item.retail)return null;
 return <p className={s.meta}>{euros(Math.round(item.retail*100))} TTC · {item.date?
  "constaté le "+item.date.split("-").reverse().join("/"):"prix conseillé"}</p>
}
function Quantity({item,qty,set,detail=false,more}:{item:Item;qty:number;set:(n:number)=>void;detail?:boolean;more?:()=>void}){
 if(!item.canQuote)return <p className={s.meta}>Consultation uniquement</p>;
 if(item.price)return <OfficineQuantity product={item.price} currentQty={qty} onCommit={set}
   variant={detail?"detail":"card"} onTiers={more} showRate/>;
 return <form className={s.quote} onSubmit={e=>{e.preventDefault();set(Number(new FormData(e.currentTarget).get("n")))}}>
  <p>{item.listHt?euros(item.listHt)+" HT/u · colis à confirmer":item.canOrder?"Tarif à confirmer":"Sur devis uniquement"}</p>
  <div><input key={qty} name="n" type="number" aria-label={"Quantité de "+item.name} defaultValue={qty||item.min} min={item.min} step={item.step} max={5000} required/>
  <button>{qty?"Modifier":item.canOrder?"Ajouter au panier":"Ajouter au devis"}</button></div>
 </form>
}
export function AccountShop({pharmacy,data,initialBrand,initialQuery,storeKey,preview=false}:{pharmacy:string;data:Inventory;initialBrand:string;initialQuery:string;storeKey:string;preview?:boolean}){
 const [query,search]=useState(initialQuery),[brand,choose]=useState(initialBrand),[universe,select]=useState(""),[family,filter]=useState("");
 const [scope,change]=useState("all"),[limit,show]=useState(24),[modal,open]=useState<Item|"cart"|null>(null);
 const [selection,save]=useState<CartQuantities>({}),[ready,restore]=useState(false),[note,write]=useState("");
 const [message,warn]=useState(""),[sent,done]=useState<{code:string;kind:RequestKind}|null>(null),[busy,lock]=useState(false);
 const {ids,toggle}=useFavorites(preview?"tr1-officine-preview-favorites-"+storeKey:undefined),nonce=useRef(""),sending=useRef(false),results=useRef<HTMLDivElement>(null);
 const key=(preview?"tr1-officine-preview-v1-":"tr1-officine-v1-")+storeKey;
 useEffect(()=>{
  let active=true;
  queueMicrotask(()=>{
   if(!active)return;
   try{
    const old=JSON.parse(localStorage.getItem(key)||"{}");
    if(old.until>Date.now()&&old.qty){
     const rows=data.items.filter(i=>validQty(i,old.qty[i.id])).slice(0,100);
     save(Object.fromEntries(rows.map(i=>[i.id,old.qty[i.id]])));
     if(rows.length!==Object.keys(old.qty).length)warn("Des lignes indisponibles ont été retirées. Vérifiez le panier.");
     else if(typeof old.nonce==="string"&&/^[a-f0-9-]{36}$/i.test(old.nonce))nonce.current=old.nonce;
    }
   }catch{}
   restore(true);
  });return ()=>{active=false};
 },[data,key]);
 useEffect(()=>{
  if(!ready)return;
  try{
   if(Object.keys(selection).length){
    nonce.current||=crypto.randomUUID();
    localStorage.setItem(key,JSON.stringify({until:Date.now()+7*86400000,qty:selection,nonce:nonce.current}));
   }
   else localStorage.removeItem(key);
  }catch{}
 },[ready,key,selection,note]);
 const order=useMemo(()=>summary(data,selection),[data,selection]);
 const {cart,lines,pending}=order;
 const amount=cart.references?euros(cart.amount)+" HT":order.orderAllowed?"À chiffrer":"Sur devis";
 const current=data.brands.find(b=>b.slug===brand);
 const guide=guides[brand];
 const items=useMemo(()=>data.items.map(i=>({i,text:searchTerms([i.name,i.sku,i.ean,i.brand,i.category,i.format].join(" ")).join(" ")})),[data]);
 const brands=data.brands.filter(b=>(!universe||catalogueUniverseFor(b.slug)===universe)&&(scope!=="installed"||b.installed));
 const pool=useMemo(()=>{
  const words=searchTerms(query);
  return items.filter(({i,text})=>(!brand||brand===i.slug)&&(!universe||catalogueUniverseFor(i.slug)===universe)
   &&(scope==="all"||scope==="installed"&&data.brands.some(b=>b.slug===i.slug&&b.installed)
    ||scope==="fav"&&ids.includes(i.id)||scope==="priced"&&(!!i.price||!!i.listHt))
   &&words.every(w=>text.includes(w))).map(x=>x.i);
 },[data,items,brand,scope,query,ids,universe]);
 const families=Array.from(new Set(pool.map(i=>i.category).filter((x):x is string=>!!x))).sort((a,b)=>a.localeCompare(b,"fr"));
 const matches=pool.filter(i=>!family||family===i.category);
 function reset(){choose("");select("");filter("");change("all");search("");show(24)}
 function update(item:Item,n:number){
  if(busy||!ready||n!==0&&!validQty(item,n))return;
  if(n&&!selection[item.id]&&lines.length>=100){warn("Maximum de 100 références par demande.");return}
  const next={...selection};if(n===0)delete next[item.id];else next[item.id]=n;
  nonce.current="";save(next);warn("");done(null);
 }
 async function transmit(kind:RequestKind){
  if(preview)return; // A preview never calls the server action.
  if(sending.current||!ready||busy||order.invalid||cart.knownMinimumBlocked||!lines.length||kind==="order"&&!order.orderAllowed)return;
  sending.current=true;warn("");lock(true);
  try{
   nonce.current||=crypto.randomUUID();
   const res=await sendQuote({kind,key:storeKey,nonce:nonce.current,note,selection,review:order.review});
   if(res.error||!res.code){warn(res.error||"Vérifiez votre historique.");return}
   save({});write("");done({code:res.code,kind});nonce.current="";
  }catch{warn("Envoi non confirmé. Consultez Mes demandes avant de réessayer.")}
  finally{sending.current=false;lock(false)}
 }
 const cartButton=<button className={s.primary} onClick={()=>open("cart")}><ShoppingBag size={17}/> Panier ({lines.length}){lines.length>0&&<strong>{pending&&cart.references?"Dès ":""}{amount}</strong>}</button>;
 const mode=(slug:string)=>slug==="vog-protect"?"Fournitures":data.brands.find(b=>b.slug===slug)?.installed?"Réassort":"Implantation";
 const picture=(i:Item)=><ProductImage compact productId={i.id} src={i.photo} name={i.name} brand={i.brand} className={ui.productImage}/>;
 return <div className={ui.main+" "+s.shop}>
  <header className={s.intro}><div><small>ESPACE OFFICINE · {pharmacy}</small>
   <h1>Votre catalogue</h1><p>{preview?"Aperçu du catalogue officine avec les tarifs professionnels généraux, sans condition négociée propre à une pharmacie.":"Choisissez une marque pour consulter ses conditions. Depuis votre panier, demandez un devis ou transmettez une commande à confirmer."}</p>
   <p>Les prix d’achat HT sont indicatifs. TR1 vérifie les tarifs et les disponibilités avec vous avant validation.</p>
   </div>{preview?<Link href="/app">Retour à l’administration <ArrowRight size={16}/></Link>:<Link href="/catalogue/mes-demandes">Mes demandes <ArrowRight size={16}/></Link>}
  </header>
  {preview&&<p role="status" className={s.info}><strong>MODE APERÇU ADMIN</strong> · Panier de simulation, isolé des pharmacies. Aucun devis ni aucune commande ne peut être transmis.</p>}
  <div className={s.bar}>
   <label><Search size={19}/><input aria-label="Rechercher dans le catalogue" type="search" placeholder="Produit, marque ou EAN" value={query} onChange={e=>{search(e.target.value);filter("");show(24)}}/></label>
   {cartButton}
  </div>
  <nav className={s.tabs} aria-label="Univers">
    <button type="button" aria-pressed={scope==="priced"&&!universe&&!brand&&!family&&!query} onClick={()=>{reset();change("priced")}}>Tous les tarifs HT</button>
    {[{value:"",label:"Tous les produits"},...catalogueUniverses].map(u=><button key={u.value} aria-pressed={universe===u.value&&!brand&&(!!universe||scope==="all")} onClick={()=>{reset();select(u.value)}}>{u.label}</button>)}
  </nav>
  <div className={s.filters}>
    <label>Marque<select value={brand} onChange={e=>{choose(e.target.value);filter("");show(24)}}><option value="">Toutes les marques</option>{brands.map(b=><option key={b.slug} value={b.slug}>{b.name}</option>)}</select></label>
    <label>Famille<select value={family} onChange={e=>{filter(e.target.value);show(24)}}><option value="">Toutes les familles</option>{families.map(f=><option key={f}>{f}</option>)}</select></label>
    <label>Afficher<select value={scope} onChange={e=>{change(e.target.value);filter("");show(24);if(e.target.value==="installed"){choose("");select("")}}}>
     <option value="all">Toutes les références</option><option value="installed">Mes marques implantées</option><option value="priced">Avec tarif HT</option><option value="fav">Mes favoris</option>
    </select></label>
    <button onClick={reset}>Réinitialiser</button>
  </div>
  {current&&guide&&<section className={s.advice}><div className={s.hero}><BrandHero name={current.name} slug={brand}/></div>
   <div><small>{mode(brand)}</small><h2>{current.name}</h2><p>{guide[0]}</p><p>{guide[1]}</p></div>
   <div><b>Par où commencer ?</b>{guide[2].map(ean=>{const i=data.items.find(p=>p.ean===ean&&p.slug===brand);
    return i?<button key={ean} onClick={()=>open(i)}>{i.name} <ChevronRight size={16}/></button>:null})}</div>
  </section>}
  {current&&<section className={s.terms} aria-label={"Conditions de "+current.name}>
   <h3>{current.name} · {current.vogFreight?"Conditions de livraison":"Conditions d’implantation"}</h3>
   <BrandBadges slug={current.slug}/>
   {current.conditions&&<p>{current.conditions}</p>}
   <BrandBenefitNote slug={current.slug}/>
   {!current.canOrder&&<p>Pour cette marque, demandez un devis à TR1 depuis votre panier.</p>}
  </section>}
  {(brand==="vog-protect"||universe==="supplies")&&<div className={s.info}>Vog Protect · Vérifiez le nombre d’unités par colis. <a target="_blank" rel="noreferrer" href="/vitrine/vog-protect#conditions-vog">Barème et documents</a></div>}
  {message&&!modal&&<p className={s.alert} role="alert">{message}</p>}
  <div className={s.count} ref={results}><span aria-live="polite">{matches.length} référence{matches.length===1?"":"s"}</span><button aria-pressed={scope==="fav"} onClick={()=>{change(scope==="fav"?"all":"fav");filter("");show(24)}}><Heart size={16} fill={scope==="fav"?"currentColor":"none"}/> Favoris</button></div>
  <div className={s.grid}>{matches.slice(0,limit).map(i=><article key={i.id} className={s.card}>
    <button className={s.pic} onClick={()=>open(i)} aria-label={"Fiche "+i.name}>{picture(i)}</button>
    <button className={s.heart} aria-label={"Favori "+i.name} aria-pressed={ids.includes(i.id)} onClick={()=>toggle(i.id)}><Heart size={17} fill={ids.includes(i.id)?"currentColor":"none"}/></button>
    <div className={s.copy}><button className={s.brand} onClick={()=>{reset();choose(i.slug);results.current?.closest("main")?.scrollIntoView()}}>{i.brand} · {mode(i.slug)}</button>
     <h3><button onClick={()=>open(i)}>{i.name}</button></h3><p className={s.meta}>{i.format}</p>
     <Retail item={i}/><div className={s.controls}><Quantity item={i} qty={selection[i.id]||0} set={n=>update(i,n)} more={()=>open(i)}/></div>
    </div>
   </article>)}</div>
  {!matches.length&&<p className={s.info}>Aucun résultat avec ces filtres. <button onClick={reset}>Voir tout le catalogue</button></p>}
  {matches.length>limit&&<button className={s.more} onClick={()=>show(n=>n+24)}>Voir plus de produits ({matches.length-limit})</button>}
  {modal&&modal!=="cart"&&<Sheet title={modal.brand+" · "+mode(modal.slug)} close={()=>open(null)}>
   <div className={s.detail}>{picture(modal)}</div><h2>{modal.name}</h2><p className={s.meta}>{heading(modal)}</p>
   <Retail item={modal}/><Quantity item={modal} qty={selection[modal.id]||0} set={n=>update(modal,n)} detail/>
   {data.brands.find(b=>b.slug===modal.slug)?.conditions&&<p className={s.info}>{data.brands.find(b=>b.slug===modal.slug)?.conditions}</p>}
   {message&&<p role="alert">{message}</p>}{lines.length>0&&cartButton}
   {modal.price&&<p>Prix d’achat HT indicatif, hors port. {modal.retail?"Le taux de marque utilise le prix public hors TVA et tient compte des unités offertes au palier choisi.":""}</p>}
   <p>{modal.description}</p><p className="whitespace-pre-line">{modal.details}</p>
   <a target="_blank" rel="noreferrer" href={modal.slug==="vog-protect"?"/vitrine/vog-protect/produits/"+encodeURIComponent(modal.vogSlug!):"/vitrine/brands/"+modal.slug+"/produits/"+modal.id}>Fiche complète et composition ↗</a>
  </Sheet>}
  {modal==="cart"&&<Sheet title={preview?"Panier de simulation":"Mon panier"} close={()=>{if(!busy)open(null)}}>
   {sent&&<p role="status" className={s.info}>{sent.kind==="order"?"Demande de commande enregistrée. TR1 doit encore la confirmer.":"Demande de devis enregistrée."} <Link href={"/catalogue/mes-demandes#"+sent.code}>Suivre ma demande</Link></p>}
   {!sent&&!lines.length&&<p>Votre panier est vide.</p>}
   <fieldset disabled={busy} className="min-w-0">
   {data.brands.map(b=>{
    const rows=lines.filter(l=>l.item.slug===b.slug);if(!rows.length)return null;
    const g=cart.groups.find(x=>x.brand.slug===b.slug);
    return <section key={b.slug} className={s.group}><h3>{b.name} · {mode(b.slug)}</h3>
      {b.conditions&&<p className={s.terms}>{b.conditions}</p>}
      {b.slug==="biodance"&&order.maskMessage&&<p className={s.info}>{order.maskMessage}</p>}
      {rows.map(({item:i,qty,bill})=><div key={i.id} className={s.row}>
       <strong>{i.name}</strong><p className={s.meta}>{i.format} · {qty} unité{qty>1?"s":""}{bill?.free?" + "+bill.free+" offerte(s)":""}</p>
       <div><button aria-label={"Diminuer "+i.name} disabled={qty<=i.min} onClick={()=>update(i,qty-i.step)}>−</button><b>{qty}</b>
       <button aria-label={"Augmenter "+i.name} disabled={qty+i.step>5000} onClick={()=>update(i,qty+i.step)}>+</button>
       <button onClick={()=>update(i,0)}>Retirer</button>
       <strong>{bill?euros(bill.cost)+" HT":"À chiffrer"}</strong></div>
      </div>)}
      {!!g?.unitsLeft&&<p>Minimum de commande · encore {g.unitsLeft} unité(s)</p>}
      {!!g?.valueLeft&&<p>Minimum de commande · encore {euros(g.valueLeft)} HT</p>}
      {g?.implantation&&<p>12 unités de chacune des 6 références donnent droit à 6 unités offertes.</p>}
    </section>
   })}
   {!!lines.length&&<>
    {cart.shipping.map(f=><p className={s.freight} key={f.name}><Truck size={16}/>{f.name} · {f.left===null?"Port à confirmer":f.left===0?"Franco atteint":euros(f.left)+" HT avant franco"}{f.left!==0&&f.fee!=null?" · port "+euros(f.fee)+" HT":""}</p>)}
    <section className={s.info}>{!!cart.references&&<h3>{pending?"Sous-total chiffré":"Total produits"} · {amount} hors port</h3>}
    {!!pending&&<p>{pending} référence(s) à chiffrer, hors total. Le port reste à confirmer pour ces lignes.</p>}
    <p>{order.orderAllowed?"TR1 vérifie les prix, le port et les disponibilités avec vous. La commande ne sera ferme qu’après votre validation.":
     order.missingMasks?"Ajustez le nombre de masques Biodance par multiple de 4, ou demandez un devis.":"Sur devis uniquement pour cette sélection · "+order.quoteOnly.join(", ")+". Pour demander une commande sur les autres références, retirez les lignes concernées."}</p></section>
    {!preview&&<label className={s.note}>Précisions pour TR1 (facultatif)<textarea rows={2} maxLength={350} value={note} onChange={e=>{write(e.target.value);nonce.current=""}}/></label>}
    {message&&<p role="alert" className={s.alert}>{message}</p>}
    {preview?<p className={s.info}>Simulation uniquement : aucune transmission possible.</p>:<div className={s.actions}>
     {order.orderAllowed&&<button className={s.primary} disabled={busy||!ready||cart.knownMinimumBlocked||order.invalid} onClick={()=>transmit("order")}>Envoyer ma demande de commande <ArrowRight size={17}/></button>}
     <button className={order.orderAllowed?s.secondary:s.primary} disabled={busy||!ready||cart.knownMinimumBlocked||order.invalid} onClick={()=>transmit("quote")}>Demander un devis à TR1</button>
     {busy&&<p role="status">Enregistrement en cours…</p>}
    </div>}
   </>}</fieldset>
   <button className={s.more} disabled={busy} onClick={()=>open(null)}>Retour au catalogue</button>
  </Sheet>}
 </div>
}
