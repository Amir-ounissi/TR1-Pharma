"use client";
import {ProductTikTokEvidence} from "@/components/catalogue/tiktok-visibility";
import {useEffect,useMemo,useState} from "react";
import Link from "next/link";
import {marketReference} from "./market-reference";

export type CatalogueProduct={
 id:string;name:string;sku:string|null;ean:string|null;format:string|null;category:string|null;price_ht:number|string|null;image_url:string|null;units_per_carton:number|null;
 description?:string|null;benefits?:string|null;actives?:string|null;inci?:string|null;usage_advice?:string|null;precautions?:string|null;vat_rate?:number|string|null;editorial_source_url?:string|null;min_qty?:number;qty_step?:number;retail_ttc?:number|string|null;requestable?:boolean;tiers?:{paid:number;free:number;price_ht:number}[];
};
const euro=new Intl.NumberFormat("fr-FR",{style:"currency",currency:"EUR"});
const money=(n:number)=>euro.format(n);
const valid=(v:unknown)=>Number(v)>0&&Number.isFinite(Number(v));
const normalize=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
const hydro=(p:CatalogueProduct,slug:string)=>slug==="biodance"&&p.category==="Masques hydrogel";
const hydroTiers=[{paid:12,price:3.50},{paid:24,price:3.20},{paid:40,price:3.10},{paid:96,price:3.00},{paid:200,price:2.80}];
function quote(p:CatalogueProduct,qty:number,hydroTotal=0,slug=""){
 if(hydro(p,slug)){const unit=[...hydroTiers].reverse().find(t=>t.paid<=hydroTotal)?.price??3.50;return {unit,free:0,total:unit*qty,net:unit};}
 const tier=[...(p.tiers??[])].filter(t=>t.paid<=qty&&t.paid>0&&valid(t.price_ht)&&(!t.free||qty%t.paid===0)).sort((a,b)=>b.paid-a.paid||b.free-a.free)[0];
 const unit=tier?Number(tier.price_ht):Number(p.price_ht)||0;
 const free=tier?.free?Math.floor(qty/tier.paid)*tier.free:0;
 return {unit,free,total:unit*qty,net:qty?unit*qty/(qty+free):unit};
}
const minOrder=(p:CatalogueProduct,slug:string)=>hydro(p,slug)?4:Math.max(1,p.min_qty||1);
const stepOrder=(p:CatalogueProduct,slug:string)=>hydro(p,slug)?4:Math.max(1,p.qty_step||1);
const roundQty=(p:CatalogueProduct,slug:string,n:number)=>{const m=minOrder(p,slug),s=stepOrder(p,slug);return m+Math.max(0,Math.ceil((n-m)/s))*s;};
const goals=[
 {id:"tester",title:"Tester",description:"Découvrir la demande avec un stock de départ limité.",multiple:1},
 {id:"implanter",title:"Implanter",description:"Installer votre sélection en rayon avec davantage de stock.",multiple:2},
 {id:"developper",title:"Implanter et développer",description:"Renforcer le stock des références que vous souhaitez soutenir.",multiple:4},
] as const;
type GoalId=typeof goals[number]["id"];
const suggestedQty=(p:CatalogueProduct,slug:string,multiple:number)=>roundQty(p,slug,minOrder(p,slug)*multiple);
export function BrandProductTable({products,slug=""}:{products:CatalogueProduct[];slug?:string}){
 const [search,setSearch]=useState(""),[category,setCategory]=useState(""),[sort,setSort]=useState("name"),[view,setView]=useState<"grid"|"list">("grid"),[quantities,setQuantities]=useState<Record<string,number>>({}),[onlySelected,setOnlySelected]=useState(false),[coef,setCoef]=useState(2);
 const [hydrated,setHydrated]=useState(false),[goalId,setGoalId]=useState<GoalId>("tester"),[quantityNotice,setQuantityNotice]=useState("");
 const goal=goals.find(g=>g.id===goalId)!;
 useEffect(()=>{try{const raw=localStorage.getItem("tr1-assortment-v1-"+slug);if(raw){const saved=JSON.parse(raw);const clean:Record<string,number>={};for(const p of products){const n=Number(saved[p.id]);if(p.requestable!==false&&valid(p.price_ht)&&Number.isSafeInteger(n)&&n>0&&n<=10000)clean[p.id]=roundQty(p,slug,n);}setQuantities(clean);}}catch{}setHydrated(true);},[slug,products]);
 useEffect(()=>{if(hydrated){try{localStorage.setItem("tr1-assortment-v1-"+slug,JSON.stringify(quantities));}catch{}}},[hydrated,slug,quantities]);
 const requestable=products.filter(p=>p.requestable!==false&&valid(p.price_ht));
 const quantityRange=(multiple:number)=>{const values=requestable.map(p=>suggestedQty(p,slug,multiple));const low=Math.min(...values),high=Math.max(...values);return low===high?`${low} unités par référence`:`${low} à ${high} unités selon la référence`;};
 const categories=useMemo(()=>Array.from(new Set(products.map(p=>p.category||"Autres références"))).sort(),[products]);
 const items=useMemo(()=>products.filter(p=>(!category||(p.category||"Autres références")===category)&&(!onlySelected||quantities[p.id]>0)&&normalize([p.name,p.ean,p.sku,p.format].filter(Boolean).join(" ")).includes(normalize(search))).sort((a,b)=>sort==="price"?Number(a.price_ht)-Number(b.price_ht):sort==="price-desc"?Number(b.price_ht)-Number(a.price_ht):a.name.localeCompare(b.name,"fr")),[products,search,category,sort,onlySelected,quantities]);
 const chosen=products.filter(p=>p.requestable!==false&&quantities[p.id]>0);
 const hydroTotal=chosen.filter(p=>hydro(p,slug)).reduce((sum,p)=>sum+quantities[p.id],0);
 const hydroShort=hydroTotal>0&&hydroTotal<12;
 const priceFor=(p:CatalogueProduct,qty:number)=>quote(p,qty,hydroTotal,slug);
 const totals=chosen.reduce((s,p)=>{const q=quantities[p.id];const v=priceFor(p,q);return {cost:s.cost+v.total,units:s.units+q,free:s.free+v.free};},{cost:0,units:0,free:0});
 const change=(p:CatalogueProduct,delta:number)=>setQuantities(old=>{const q=old[p.id]||0;const step=hydro(p,slug)?4:Math.max(1,p.qty_step||1),min=hydro(p,slug)?4:Math.max(1,p.min_qty||1);return {...old,[p.id]:delta>0?(q?q+step:suggestedQty(p,slug,goal.multiple)):q<=min?0:Math.max(min,q-step)};});
 const applySuggestion=()=>{setQuantities(old=>{const next={...old};for(const p of chosen)next[p.id]=suggestedQty(p,slug,goal.multiple);return next;});setQuantityNotice(`Quantités adaptées à l’objectif « ${goal.title} » pour ${chosen.length} référence${chosen.length>1?"s":""}. Vous pouvez les ajuster avec + et −.`);};
 const [fallbackVat,setFallbackVat]=useState(20),[sellThrough,setSellThrough]=useState(100);
 const economics=chosen.reduce((a,p)=>{
  const q=quantities[p.id],v=priceFor(p,q),units=q+v.free;
  const obs=marketReference(p.ean);
  const hasPvc=valid(p.retail_ttc),hasMarket=valid(obs?.mean);
  const retail=hasPvc?Number(p.retail_ttc):hasMarket?Number(obs?.mean):v.net*coef;
  const knownVat=p.vat_rate!==null&&p.vat_rate!==undefined&&p.vat_rate!==""&&Number.isFinite(Number(p.vat_rate))&&Number(p.vat_rate)>=0&&Number(p.vat_rate)<=100;
  const vat=knownVat?Number(p.vat_rate):fallbackVat;
  return {ttc:a.ttc+retail*units,ht:a.ht+retail*units/(1+vat/100),pvc:a.pvc+(hasPvc?1:0),market:a.market+(!hasPvc&&hasMarket?1:0),simulated:a.simulated+(!hasPvc&&!hasMarket?1:0),unknownVat:a.unknownVat+(knownVat?0:1)};
 },{ttc:0,ht:0,pvc:0,market:0,simulated:0,unknownVat:0});
 const gross=economics.ht-totals.cost;
 const recovery=economics.ht>0?totals.cost/economics.ht*100:0;
 const scenarioRevenue=economics.ht*sellThrough/100;
 const note=chosen.map(p=>p.name+" × "+quantities[p.id]+(priceFor(p,quantities[p.id]).free?" (+"+priceFor(p,quantities[p.id]).free+" UG)":"")).join("\n");
 const downloadSelection=()=>{const cell=(v:unknown)=>{const t=String(v??"");return "\""+(/^[=+@\-]/.test(t)?"\u0027"+t:t).replaceAll("\"","").replaceAll("\r"," ").replaceAll("\n"," ")+"\"";};const lines=[["Produit","EAN","Quantité facturée","UG","PA HT net","Total HT"],...chosen.map(p=>{const q=quantities[p.id],v=priceFor(p,q);return [p.name,p.ean||p.sku,q,v.free,v.net.toFixed(2).replace(".",","),v.total.toFixed(2).replace(".",",")];}),["TOTAL","",totals.units,totals.free,"",totals.cost.toFixed(2).replace(".",",")]];const blob=new Blob(["\uFEFF"+lines.map(l=>l.map(cell).join(";")).join("\r\n")],{type:"text/csv;charset=utf-8"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="TR1-implantation-"+slug+".csv";a.click();URL.revokeObjectURL(url);};
 const requestHref="/vitrine?marque="+encodeURIComponent(slug)+"&projet="+encodeURIComponent(("Objectif : "+goal.title+"\nProjet d'implantation indicatif :\n"+note+"\nBudget HT estimé : "+money(totals.cost)).slice(0,1500))+"#contact";
 return <div className="mt-5 space-y-5">
  {requestable.length>0&&<section aria-labelledby="stock-goal-title" className="rounded-2xl border border-[#dce4df] bg-white p-4 sm:p-6">
   <p className="text-sm font-bold uppercase tracking-widest text-[#a66a43]">Des quantités adaptées à votre projet</p>
   <h3 id="stock-goal-title" className="mt-1 text-xl font-extrabold">Quel est votre objectif ?</h3>
   <p className="mt-2 text-base leading-6 text-[#64747c]">Choisissez votre objectif, puis les produits adaptés à votre clientèle. Une quantité de départ vous est suggérée pour chaque référence ajoutée.</p>
   <div className="mt-4 grid gap-3 sm:grid-cols-3">{goals.map(g=><button key={g.id} type="button" aria-pressed={goalId===g.id} onClick={()=>{setGoalId(g.id);setQuantityNotice("");}} className={"rounded-xl border p-4 text-left transition-colors "+(goalId===g.id?"border-[#31576a] bg-[#edf3f0] ring-1 ring-[#31576a]":"border-[#dce4df] bg-white hover:bg-[#f7f8f5]")}>
    <span className="block text-base font-bold">{g.title}</span>
    <span className="mt-2 block text-sm leading-5 text-[#526a76]">{g.description}</span>
    <span className="mt-4 block text-lg font-bold text-[#142941]">{quantityRange(g.multiple)}</span>
    <span className="mt-1 block text-sm text-[#526a76]">Suggestion modifiable</span>
   </button>)}</div>
   <p className="mt-4 text-sm leading-5 text-[#64747c]">Ces repères de stock respectent les minimums et multiples de commande. Ajustez-les selon votre espace, votre budget et les ventes attendues. Le budget se calcule à partir de vos produits et quantités.</p>
   {chosen.length>0&&<div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#dce4df] pt-4"><p className="text-sm text-[#526a76]">Vos {chosen.length} référence{chosen.length>1?"s":""} et quantités sont conservées. Appliquez la suggestion pour adapter les quantités déjà sélectionnées.</p><button type="button" onClick={applySuggestion} className="min-h-11 rounded-lg bg-[#142941] px-4 py-3 text-sm font-bold text-white">Appliquer les quantités « {goal.title} » à ma sélection</button></div>}
   <p role="status" aria-live="polite" className="mt-2 text-sm text-[#31576a]">{quantityNotice}</p>
  </section>}

  <div className="rounded-2xl border border-[#dce4df] bg-white p-4 shadow-sm">
   <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_auto]">
    <label className="grid gap-1 text-xs font-bold">Rechercher un produit ou EAN<input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Nom, EAN, format…" className="min-h-12 rounded-xl border border-[#dce4df] px-3 text-sm font-normal"/></label>
    <label className="grid gap-1 text-xs font-bold">Famille<select value={category} onChange={e=>setCategory(e.target.value)} className="min-h-12 rounded-xl border border-[#dce4df] bg-white px-3 text-sm font-normal"><option value="">Toutes</option>{categories.map(c=><option key={c}>{c}</option>)}</select></label>
    <label className="grid gap-1 text-xs font-bold">Trier<select value={sort} onChange={e=>setSort(e.target.value)} className="min-h-12 rounded-xl border border-[#dce4df] bg-white px-3 text-sm font-normal"><option value="name">Nom A–Z</option><option value="price">Prix croissant</option><option value="price-desc">Prix décroissant</option></select></label>
    <div className="flex items-end gap-1"><button type="button" aria-pressed={view==="grid"} onClick={()=>setView("grid")} className={"min-h-12 rounded-xl px-4 text-xs font-bold "+(view==="grid"?"bg-[#142941] text-white":"border")}>Visuels</button><button type="button" aria-pressed={view==="list"} onClick={()=>setView("list")} className={"min-h-12 rounded-xl px-4 text-xs font-bold "+(view==="list"?"bg-[#142941] text-white":"border")}>Liste</button></div>
   </div>
   <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-3 text-xs text-[#526a76]"><span>{items.length} / {products.length} références</span>{chosen.length>0&&<button type="button" onClick={()=>{setQuantities({});setOnlySelected(false);}} className="underline">Vider la sélection</button>}<label className="flex items-center gap-2"><input type="checkbox" checked={onlySelected} onChange={e=>setOnlySelected(e.target.checked)}/> Ma sélection ({chosen.length})</label><label className="flex items-center gap-2">Coefficient simulé <select value={coef} onChange={e=>setCoef(Number(e.target.value))} className="rounded-lg border bg-white p-2">{[1.5,1.6,1.8,2,2.2,2.5,3].map(c=><option key={c} value={c}>× {c.toFixed(2)}</option>)}</select></label></div>
   <p className="mt-2 text-[11px] leading-5 text-[#64747c]">Coefficient = PV TTC / PA HT net. Taux de marque = (PV HT − PA HT net) / PV HT. Prix publics rapprochés par nom et format, sans garantie EAN côté revendeur ; promotions et relevés antérieurs possibles. Prix conseillés et simulés non contraignants.</p>
  </div>
  {slug==="biodance"&&<section className="rounded-2xl border border-[#dce4df] bg-white p-4"><h3 className="font-bold">Masques hydrogel · paliers cumulés</h3><p className="mt-1 text-xs text-[#64747c]">Minimum 12 masques au total, multiples de 4. Panachage des cinq références. Source : catalogue commercial Biodance / Amalfi.</p><div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">{hydroTiers.map(t=><div key={t.paid} className={"rounded-xl p-3 text-xs "+(hydroTotal>=t.paid?"bg-[#e9eee9]":"bg-[#f5f5f0]")}><div>Dès {t.paid} u.</div><strong>{money(t.price)} HT</strong></div>)}</div><p className="mt-3 text-sm font-bold">{hydroTotal} masques sélectionnés {hydroShort?"· encore "+(12-hydroTotal)+" pour atteindre le minimum":""}</p><p className="mt-1 text-[11px] text-[#64747c]">Le code EAN du masque Caviar diffère entre les sources : confirmation du code et du format par le fournisseur.</p></section>}
  {["vitalora","bloomster","noto"].includes(slug)&&<section className="rounded-2xl border border-[#dce4df] bg-white p-4"><h3 className="font-bold">Avantages Althesia · septembre 2026</h3><div className="mt-3 grid gap-3 text-xs sm:grid-cols-3"><div className="rounded-xl bg-[#f5f5f0] p-3"><strong>Remise multimarque</strong><p className="mt-1">2 marques : 2,5 % · 3 marques : 5 % ; 500 € minimum par marque et par an.</p></div><div className="rounded-xl bg-[#f5f5f0] p-3"><strong>Franco de port</strong><p className="mt-1">1 marque : 200 € HT · 2 : 300 € HT · 3 : 400 € HT.</p><p className="mt-1 font-bold">{totals.cost>=200?"Seuil 1 marque atteint":money(Math.max(0,200-totals.cost))+" HT avant franco 1 marque"}</p></div><div className="rounded-xl bg-[#f5f5f0] p-3"><strong>Avantage annuel en UG</strong><p className="mt-1">CA N−1 de 5/10/25/50 k€ : 2/3/5/7 % en UG au choix.</p></div></div><p className="mt-2 text-[11px] text-[#64747c]">Conditions documentées, sous confirmation de la marque. Les remises multimarques et annuelles ne sont pas déduites du budget estimé.</p></section>}
  {chosen.length>0&&<section id="etude-commerciale" className="scroll-mt-24 rounded-2xl border border-[#c9d8d3] bg-white p-5 sm:p-6">
   <p className="text-[10px] font-bold uppercase tracking-widest text-[#a66a43]">Étude commerciale · votre officine</p>
   <h3 className="mt-1 text-xl font-extrabold">Votre potentiel économique</h3>
   <p className="mt-2 text-sm leading-6 text-[#64747c]">Simulation de la revente de votre assortiment, unités offertes incluses. Il ne s’agit pas d’une prévision de ventes.</p>
   <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
    {[[money(totals.cost)+" HT","Investissement produits"],[money(economics.ttc)+" TTC","CA potentiel · stock vendu"],[money(gross)+" HT","Marge brute potentielle"],[economics.ht>0?(gross/economics.ht*100).toFixed(1)+" %":"—","Taux de marque"]].map(([v,l])=><div key={l} className="rounded-xl bg-[#f1f4f0] p-4"><p className="text-lg font-extrabold tracking-tight">{v}</p><p className="mt-1 text-xs text-[#64747c]">{l}</p></div>)}
   </div>
   <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#536b79]"><span>{chosen.length} références</span><span>{totals.units+totals.free} unités revendables ({totals.free} UG)</span><span>Coefficient global : × {totals.cost>0?(economics.ttc/totals.cost).toFixed(2):"—"}</span></div>
   <div className="mt-4 rounded-xl border border-[#e0e4df] p-4">
    <div className="flex flex-wrap items-center justify-between gap-2"><label htmlFor="sell-through" className="text-sm font-bold">Hypothèse de stock écoulé en valeur</label><strong>{sellThrough} %</strong></div>
    <input id="sell-through" type="range" min={0} max={100} step={5} value={sellThrough} onChange={e=>setSellThrough(Number(e.target.value))} className="mt-3 w-full accent-[#31576a]"/>
    <div className="mt-3 grid gap-3 sm:grid-cols-2 text-sm"><div><p className="text-xs text-[#64747c]">CA HT de ce scénario</p><strong>{money(scenarioRevenue)}</strong></div><div><p className="text-xs text-[#64747c]">CA HT moins investissement initial</p><strong>{money(scenarioRevenue-totals.cost)}</strong></div></div>
    <p className="mt-3 text-xs leading-5 text-[#64747c]">{recovery<=100?"Récupération théorique de l’investissement à partir de "+recovery.toFixed(1)+" % de la valeur de vente HT du stock.":"Même à 100 % de revente, le CA HT estimé ne couvre pas l’investissement initial."} Hors charges, transport, remises de revente, invendus et délais de paiement.</p>
   </div>
   <p className="mt-4 text-xs leading-5 text-[#64747c]">Prix de vente utilisés : {economics.pvc} PVC conseillés, {economics.market} relevés de prix publics, {economics.simulated} prix simulés au coefficient choisi. Les prix publics sont indicatifs.</p>
   {economics.unknownVat>0&&<label className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[#64747c]">TVA hypothétique pour {economics.unknownVat} référence(s) sans taux documenté : <select value={fallbackVat} onChange={e=>setFallbackVat(Number(e.target.value))} className="rounded-lg border bg-white p-2">{[5.5,10,20].map(v=><option key={v} value={v}>{v} %</option>)}</select></label>}
   {hydroShort&&<p className="mt-3 text-xs font-bold text-[#8b6345]">Minimum commercial Biodance non atteint : simulation indicative.</p>}
  </section>}
  <div className={view==="grid"?"grid gap-4 sm:grid-cols-2 xl:grid-cols-3":"grid gap-2"}>
   {items.map(p=>{const q=quantities[p.id]||0;const v=priceFor(p,q||(hydro(p,slug)?4:Math.max(1,p.min_qty||1)));const obs=marketReference(p.ean);const observed=obs?.mean??0;const retail=valid(p.retail_ttc)?Number(p.retail_ttc):observed;const blocked=p.requestable===false;return <article key={p.id} className={"overflow-hidden rounded-2xl border bg-white p-4 "+(q?"border-[#789b8d] ring-1 ring-[#789b8d]":"border-[#e2e5e1]")+(view==="list"?" sm:grid sm:grid-cols-[72px_1.6fr_1fr_auto] sm:items-center sm:gap-4":"")}>
    <div className={"flex items-center justify-center overflow-hidden rounded-xl bg-[#f5f5f0] "+(view==="grid"?"h-40":"h-16")}>{p.image_url?<img src={p.image_url} alt={p.name} loading="lazy" className="h-full w-full object-contain p-2" onError={e=>{e.currentTarget.style.display="none"}}/>:<span className="text-[11px] text-[#73818a]">Visuel non disponible</span>}</div>
    <div className="mt-3"><p className="text-[10px] font-bold uppercase tracking-wide text-[#9c6949]">{p.category||"Assortiment"}</p><h3 className="mt-1 text-sm font-extrabold leading-snug">{p.name}</h3><p className="mt-1 text-xs text-[#64747c]">{[p.format,p.ean||p.sku].filter(Boolean).join(" · ")}</p>{[p.description,p.benefits,p.actives,p.inci,p.usage_advice,p.precautions].some(Boolean)&&<details className="mt-2 text-xs text-[#64747c]"><summary className="cursor-pointer font-bold">Fiche produit</summary><div className="mt-2 space-y-2">{[["Présentation",p.description],["Bénéfices",p.benefits],["Actifs",p.actives],["Composition / INCI",p.inci],["Utilisation",p.usage_advice],["Précautions",p.precautions]].filter(([,value])=>Boolean(value)).map(([label,value])=><div key={label}><p className="font-bold">{label}</p><p className="whitespace-pre-line leading-5">{value}</p></div>)}{p.editorial_source_url?.startsWith("https://")&&<a href={p.editorial_source_url} target="_blank" rel="noopener noreferrer" className="underline">Source produit</a>}</div></details>}<ProductTikTokEvidence slug={slug} ean={p.ean}/>{blocked&&<p className="mt-2 text-xs font-bold text-[#8b6345]">Hors sélection d'implantation</p>}</div>
    <div className="mt-3 space-y-2 rounded-xl bg-[#f7f8f5] p-3 text-xs"><div className="flex justify-between gap-2"><span>Achat HT indicatif</span><strong>{valid(p.price_ht)?money(v.unit):"Sur devis"}</strong></div>{v.free>0&&<div className="flex justify-between"><span>Net HT / unité avec UG</span><strong>{money(v.net)}</strong></div>}{retail>0?<><div className="flex justify-between gap-2"><span>{valid(p.retail_ttc)?"PVC conseillé TTC":obs&&obs.count>1?"Prix public moyen TTC":"Prix public relevé TTC"}</span><strong>{money(retail)}</strong></div><div className="flex justify-between gap-2"><span>Coefficient indicatif</span><strong className="text-[#31576a]">× {v.net>0?(retail/v.net).toFixed(2):"—"}</strong></div>{valid(p.vat_rate)&&v.net>0&&<div className="flex justify-between gap-2"><span>Taux de marque indicatif</span><strong>{((1-v.net/(retail/(1+Number(p.vat_rate)/100)))*100).toFixed(1)} %</strong></div>}{!valid(p.retail_ttc)&&obs&&<details className="text-[10px]"><summary className="cursor-pointer underline">{obs.count} relevé{obs.count>1?"s":""} · {money(obs.min)}{obs.count>1?" – "+money(obs.max):""}</summary>{obs.sources.map((s,i)=><a key={i} href={s.url} target="_blank" rel="noopener noreferrer" className="mt-1 block underline">{new URL(s.url).hostname} · {money(s.price)}</a>)}</details>}</>:<div className="flex justify-between gap-2"><span>PV TTC simulé (× {coef})</span><strong>{v.net>0?money(v.net*coef):"—"}</strong></div>}{!!p.tiers?.length&&<details className="border-t pt-2"><summary className="cursor-pointer font-bold">Paliers & unités offertes</summary>{p.tiers.map((t,i)=><div key={i} className="mt-1 flex justify-between"><span>{t.paid} u. {t.free?"+ "+t.free+" UG":""}</span><span>{money(Number(t.price_ht))} HT</span></div>)}</details>}</div>
    <div className="mt-3">{!blocked&&valid(p.price_ht)&&<p className="mb-2 text-sm text-[#31576a]">{goal.title} : {suggestedQty(p,slug,goal.multiple)} u. suggérées</p>}<div className="flex items-center justify-between gap-2"><span className="text-[11px] text-[#64747c]">{p.units_per_carton?"Carton : "+p.units_per_carton:"Min. "+(hydro(p,slug)?4:(p.min_qty||1))+" u."}</span>{!blocked&&valid(p.price_ht)&&<div className="flex items-center gap-2"><button type="button" aria-label={"Retirer "+p.name} onClick={()=>change(p,-1)} disabled={!q} className="h-10 w-10 rounded-lg border text-lg disabled:opacity-30">−</button><span className="min-w-6 text-center text-sm font-bold">{q}</span><button type="button" aria-label={"Ajouter "+p.name} onClick={()=>change(p,1)} className="h-10 w-10 rounded-lg bg-[#142941] text-xl text-white">+</button></div>}</div></div>
   </article>})}
  </div>
  {!items.length&&<div className="rounded-xl border bg-white p-8 text-center text-sm">Aucune référence ne correspond à votre recherche. <button type="button" onClick={()=>{setSearch("");setCategory("");setOnlySelected(false)}} className="font-bold underline">Réinitialiser</button></div>}
  {chosen.length>0&&<div className="sticky bottom-2 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#142941] p-4 text-white shadow-xl"><div><p className="text-xs text-white/80">{chosen.length} références · {totals.units} unités {totals.free?"+ "+totals.free+" UG":""}</p><p className="text-xl font-bold">{money(totals.cost)} HT <span className="text-xs font-normal text-white/70">estimé</span></p></div><a href="#etude-commerciale" className="rounded-full border border-white/40 px-4 py-3 text-xs font-bold">Voir la rentabilité</a><button type="button" onClick={downloadSelection} className="rounded-full border border-white/40 px-4 py-3 text-xs font-bold">Exporter CSV</button>{hydroShort?<span className="text-xs text-white">Ajoutez {12-hydroTotal} masques pour atteindre le minimum.</span>:<Link href={requestHref} className="rounded-full bg-[#edc197] px-5 py-3 text-sm font-bold text-[#142941]">Demander mon implantation</Link>}</div>}
 </div>;
}
