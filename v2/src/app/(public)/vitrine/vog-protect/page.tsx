import type {Metadata} from "next";
import Link from "next/link";
import Image from "next/image";
import {ArrowDown, ArrowLeft, ArrowRight, FileText} from "lucide-react";
import styles from "../catalogue-design.module.css";

const pdf="/documents/vog-protect-catalogue-illustre-decembre-2026.pdf";
const textPdf="/documents/vog-protect-bareme-ht-decembre-2026.pdf";
const images="/images/vog-protect/decembre-2026";

export const metadata:Metadata={
 title:"Vog Protect / VP Santé · Tarifs professionnels HT | TR1 PHARMA",
 description:"Conditions commerciales et barème d’achat HT Vog Protect / VP Santé, catalogue fournisseur de décembre 2026.",
 // Accessible sans compte, sans indexation des montants professionnels.
 robots:{index:false,follow:true},
};

const sections=[
 ["Nouveautés",5],["Hygiène nasale et respiratoire",19],["Tests et autotests",25],
 ["Appareils de mesure",37],["Protection individuelle",40],["Santé au quotidien",44],
 ["Bouillottes",48],["Puériculture",56],["Beauté et soin du corps",62],["Hygiène",75],
 ["Hygiène bucco-dentaire",81],["Bien-être",90],["Premiers secours et voyage",92],
 ["Diabète",101],["Consommables officine",104],["Produits d’été",111],
] as const;

const examples=[
 {title:"Sérum physiologique 500 ml",ean:"3667373008681",page:20,tiers:[[20,171],[60,159],[120,145],[300,137],[1280,135]],pack:20},
 {title:"Sérum physiologique 1 L",ean:"3667373008674",page:20,tiers:[[12,199],[60,185],[120,180],[300,175],[576,169]],pack:12},
 {title:"Pilulier semainier 7 compartiments",ean:"3667373011674",page:46,tiers:[[6,249],[12,199],[24,189]],pack:6,bonus:"Dès 24 unités achetées : 2 offertes, soit 1,74 € HT par unité reçue."},
 {title:"Pilulier semainier 28 compartiments",ean:"3667373011681",page:46,tiers:[[6,349],[12,319],[24,299]],pack:6,bonus:"Dès 24 unités achetées : 2 offertes, soit 2,76 € HT par unité reçue."},
];
const currency=new Intl.NumberFormat("fr-FR",{style:"currency",currency:"EUR"});
const units=new Intl.NumberFormat("fr-FR");
const sourcePage=(page:number)=>pdf+"#page="+page;

export default function VogProtectSupplierTerms(){
 return <main id="contenu" className={styles.page}><div className={styles.shell}>
  <nav aria-label="Fil d’Ariane" className="mb-4 text-xs font-semibold text-[var(--catalogue-muted)]"><Link href="/vitrine">Catalogue</Link> / Vog Protect</nav>
  <section className="rounded-3xl bg-[var(--catalogue-ink)] p-5 text-[var(--catalogue-on-ink)] sm:p-9 lg:p-12" aria-labelledby="titre-vog">
   <p className={styles.heroKicker}>Officine · Édition décembre 2026</p>
   <h1 id="titre-vog" className={styles.shopHeroTitle+" !text-balance"}>Vog Protect <em>/ VP Santé</em></h1>
   <p className="mt-4 max-w-xl text-sm leading-6 text-[var(--catalogue-on-ink)]">Consultez les prix d’achat professionnels HT, les paliers, les unités offertes et les conditions du catalogue fournisseur, sans compte.</p>
   <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
    <a className={styles.primary} href={pdf}><FileText size={17} aria-hidden="true"/> Ouvrir le catalogue illustré</a>
    <a className={styles.secondary} href="#produits-vog">Voir les produits en photo <ArrowDown size={16} aria-hidden="true"/></a>
    <a className={styles.secondary} href="#conditions-vog">Voir les conditions <ArrowDown size={16} aria-hidden="true"/></a>
   </div>
   <p className="mt-4 text-xs font-medium text-[var(--catalogue-on-ink)]">Catalogue fournisseur · 16 rayons · Prix d’achat HT · Consultation sans commande</p>
  </section>

  <section id="conditions-vog" className={styles.sectionAnchor+" mt-8"} aria-labelledby="titre-conditions">
   <p className={styles.brandTag}>Transport et paliers</p>
   <h2 id="titre-conditions" className={styles.sectionTitle+" mt-1"}>Conditions commerciales</h2>
   <dl className="mt-4 grid gap-3 md:grid-cols-3">
    <div className="rounded-2xl border border-[var(--catalogue-line)] bg-white p-4 sm:p-5"><dt className="text-sm font-bold text-[var(--catalogue-ink)]">Franco général</dt><dd className="mt-1 text-2xl font-bold text-[var(--catalogue-ink)]">150 € HT</dd><dd className="mt-1 text-sm leading-6 text-[var(--catalogue-muted)]">Hors commande exclusive.</dd></div>
    <div className="rounded-2xl border border-[var(--catalogue-line)] bg-white p-4 sm:p-5"><dt className="text-sm font-bold text-[var(--catalogue-ink)]">Franco sérum physiologique</dt><dd className="mt-1 text-2xl font-bold text-[var(--catalogue-ink)]">199 € HT</dd><dd className="mt-1 text-sm leading-6 text-[var(--catalogue-muted)]">Pour les flacons de 500 ml et 1 L.</dd></div>
    <div className="rounded-2xl border border-[var(--catalogue-line)] bg-white p-4 sm:p-5"><dt className="text-sm font-bold text-[var(--catalogue-ink)]">Livraison annoncée</dt><dd className="mt-1 text-2xl font-bold text-[var(--catalogue-ink)]">24 h</dd><dd className="mt-1 text-sm leading-6 text-[var(--catalogue-muted)]">Au départ de Paris. Délai à confirmer avec le fournisseur.</dd></div>
   </dl>
   <p className="mt-3 text-xs leading-5 text-[var(--catalogue-muted)]">Source : <a className="font-semibold underline underline-offset-2" href={sourcePage(3)}>catalogue fournisseur, p. 3</a>. Le franco est un seuil de livraison offerte, pas un minimum de commande.</p>
   <details className="mt-4 rounded-xl border border-[var(--catalogue-line)] bg-[var(--catalogue-surface)] px-4 py-2">
    <summary className="min-h-11 cursor-pointer py-3 text-sm font-bold text-[var(--catalogue-ink)]">Exceptions sur certaines précommandes d’été</summary>
    <ul className="mb-3 space-y-2 text-sm leading-6 text-[var(--catalogue-muted)]">
     <li>Brumisateurs : franco de 175 € HT pour l’offre <a className="underline" href={sourcePage(112)}>p. 112</a>.</li>
     <li>Ventilateurs et gourde brumisateur : franco de 150 € HT pour l’offre <a className="underline" href={sourcePage(113)}>p. 113</a>.</li>
     <li>Ces deux offres excluent le sérum physiologique, les sacs et les cotons. Elles sont proposées en précommande, dans la limite des stocks disponibles.</li>
    </ul>
   </details>
  </section>

  <section id="produits-vog" className={styles.sectionAnchor+" mt-9"} aria-labelledby="titre-paliers">
   <p className={styles.brandTag}>Exemples tirés du catalogue</p>
   <h2 id="titre-paliers" className={styles.sectionTitle+" mt-1"}>Prix d’achat et unités offertes</h2>
   <p className="mt-2 text-sm leading-6 text-[var(--catalogue-muted)]">Les paliers ci-dessous indiquent la quantité payante et le prix d’achat unitaire HT. Le barème complet détaille les autres références et conditionnements.</p>
   <div className="mt-5 grid gap-4 md:grid-cols-2">
    {examples.map(item=><article key={item.ean} className="min-w-0 rounded-2xl border border-[var(--catalogue-line)] bg-[var(--catalogue-white)] p-4 sm:p-5">
     <div className="grid grid-cols-[5.5rem_1fr] items-center gap-3 sm:grid-cols-[7rem_1fr] sm:gap-4">
      <div className="grid aspect-square place-items-center rounded-xl border border-[var(--catalogue-line)] bg-white p-2">
       <Image unoptimized src={images+"/"+item.ean+".webp"} alt={item.title} width={330} height={330} className="h-full w-full object-contain"/>
      </div>
      <div className="min-w-0">
       <h3 className="text-base font-bold text-[var(--catalogue-ink)] sm:text-lg">{item.title}</h3>
       <p className="mt-1 text-xs leading-5 text-[var(--catalogue-muted)]">EAN {item.ean} · Colis de {item.pack} unités</p>
      </div>
     </div>
     <table className="mt-3 w-full table-fixed border-collapse text-sm">
      <caption className="sr-only">Paliers de prix d’achat de {item.title}</caption>
      <thead><tr className="border-b border-[var(--catalogue-line)] text-[var(--catalogue-muted)]"><th scope="col" className="py-2 text-left">Unités payantes</th><th scope="col" className="py-2 text-right">Prix unitaire HT</th></tr></thead>
      <tbody>{item.tiers.map(([qty,cents])=><tr key={qty} className="border-b border-[var(--catalogue-line)]"><th scope="row" className="py-2 text-left font-medium">{units.format(qty)}</th><td className="py-2 text-right font-bold text-[var(--catalogue-ink)]">{currency.format(cents/100)}</td></tr>)}</tbody>
     </table>
     {item.bonus&&<p className="mt-3 rounded-lg bg-[var(--catalogue-surface)] px-3 py-2 text-sm font-semibold text-[var(--catalogue-ink)]">{item.bonus}</p>}
     <a className="mt-2 inline-flex min-h-11 items-center gap-1 text-xs font-semibold underline underline-offset-2" href={sourcePage(item.page)}>Voir la page {item.page} du barème <ArrowRight size={13} aria-hidden="true"/></a>
    </article>)}
   </div>
  </section>

  <section className="mt-9" aria-labelledby="titre-rayons">
   <div className="flex flex-wrap items-end justify-between gap-3">
    <div><p className={styles.brandTag}>Document fournisseur</p><h2 id="titre-rayons" className={styles.sectionTitle+" mt-1"}>Barème complet par rayon</h2></div>
    <a className={styles.category} href={pdf}><FileText size={15} aria-hidden="true"/> PDF illustré · 121 pages · 12 Mo</a>
   </div>
   <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--catalogue-muted)]">Chaque aperçu ouvre le rayon correspondant dans le catalogue illustré de décembre 2026. Les barèmes, références et photographies sont ceux du fournisseur.</p>
   <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
    {sections.map(([title,page])=><li key={page} className="min-w-0">
     <a href={sourcePage(page)} className="group flex h-full flex-col overflow-hidden rounded-xl border border-[var(--catalogue-line)] bg-white text-sm font-semibold text-[var(--catalogue-ink)] hover:border-[#52675a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#254638]">
      <div className="flex h-32 items-start justify-center overflow-hidden bg-[var(--catalogue-surface)] px-3 pt-2 sm:h-40">
       <Image unoptimized src={images+"/rayon-"+page+".webp"} width={298} height={422} className="h-auto w-full max-w-[10rem] rounded-sm shadow-sm" alt=""/>
      </div>
      <div className="flex flex-1 items-start justify-between gap-2 border-t border-[var(--catalogue-line)] px-3 py-3"><span>{title}</span><span className="shrink-0 text-xs text-[var(--catalogue-muted)]">p. {page}</span></div>
     </a>
    </li>)}
   </ul>
   <a className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-semibold underline underline-offset-2" href={textPdf}><FileText size={15} aria-hidden="true"/> Ouvrir la version texte légère</a>
  </section>

  <footer className="mt-8 border-t border-[var(--catalogue-line)] pt-4">
   <p className="max-w-3xl text-sm leading-6 text-[var(--catalogue-muted)]">Ces montants sont des prix de barème fournisseur HT destinés aux officines, pas des prix publics conseillés ni des conditions négociées propres à TR1. Vérifiez prix, quantités, disponibilité et frais applicables avec le fournisseur avant toute commande. Aucune commande ne peut être passée depuis cette page.</p>
   <Link href="/vitrine" className="mt-2 inline-flex min-h-11 items-center gap-2 text-sm font-bold text-[var(--catalogue-ink)]"><ArrowLeft size={16} aria-hidden="true"/> Retour au catalogue TR1</Link>
  </footer>
 </div></main>;
}
