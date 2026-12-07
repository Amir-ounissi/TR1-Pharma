import type {Metadata} from "next";
import Link from "next/link";
import Image from "next/image";
import {ArrowDown, ArrowLeft, ArrowRight, FileText} from "lucide-react";
import styles from "../catalogue-design.module.css";
import {VogGrid} from "./vog-grid";
import {vogFamilies,vogPdf as pdf,vogPdfPage as sourcePage,vogPreview,vogProducts,vogSpreadsheet,vogTextPdf as textPdf} from "./catalogue-data";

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

export default function VogProtectSupplierTerms(){
 return <main id="contenu" className={styles.page}><div className={styles.shell}>
  <nav aria-label="Fil d’Ariane" className="mb-4 text-xs font-semibold text-[var(--catalogue-muted)]"><Link href="/vitrine">Catalogue</Link> / Vog Protect</nav>
  <section className={styles.brandMasthead} aria-labelledby="titre-vog">
   <div className={styles.brandMastheadCopy}>
    <p className={styles.brandTag}>Fournitures pour l’officine</p>
    <h1 id="titre-vog" className={styles.brandMastheadTitle}>Vog Protect</h1>
    <p className="mt-3 max-w-lg text-sm leading-6 text-[var(--catalogue-muted)]">VP Santé est un grossiste multimarque : matériel, consommables, hygiène et parapharmacie, avec les tarifs d’achat fournisseur en HT.</p>
    <div className="mt-4 flex flex-wrap gap-2.5">
     <a className={styles.primary} href="#produits-vog">Voir les produits <ArrowDown size={16} aria-hidden="true"/></a>
     <a className={styles.category+" "+styles.brandAction} href="#conditions-vog">Conditions commerciales</a>
    </div>
   </div>
   <div className="relative grid min-h-[140px] grid-cols-2 items-center gap-2 overflow-hidden bg-[var(--catalogue-media)] p-4 sm:min-h-[240px] sm:p-8 lg:p-10">
    {vogPreview.map(product=><Image unoptimized key={product.ref} src={product.photo!} width={330} height={330} alt={product.name} className="mx-auto max-h-36 w-full max-w-[220px] object-contain mix-blend-multiply md:max-h-[260px]"/>)}
   </div>
  </section>
  <nav className={styles.brandTabs} aria-label="Explorer Vog Protect">
   <a href="#produits-vog" className={styles.category}>Les produits</a>
   <a href="#conditions-vog" className={styles.category}>Conditions commerciales</a>
   <a href={pdf} className={styles.category}>Catalogue PDF <FileText size={15} aria-hidden="true"/></a>
  </nav>

  <section id="produits-vog" className={styles.sectionAnchor+" mt-8"} aria-labelledby="titre-produits-vog">
   <p className={styles.brandTag}>Catalogue fournisseur</p>
   <h2 id="titre-produits-vog" className={styles.sectionTitle+" mb-2 mt-1"}>Tous les produits</h2>
   <p className="mb-4 text-sm leading-6 text-[var(--catalogue-muted)]">Tarifs catalogue HT issus de l’<a href={vogSpreadsheet} className="font-semibold underline underline-offset-2">export public Vog Protect du 7 décembre 2026</a>. Les paliers et la disponibilité sont à confirmer auprès du fournisseur.</p>
   <VogGrid products={vogProducts.map(({gallery,...item})=>{void gallery;return item})} families={vogFamilies}/>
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

  <section className="mt-9" aria-labelledby="titre-rayons">
   <div className="flex flex-wrap items-end justify-between gap-3">
    <div><p className={styles.brandTag}>Document fournisseur</p><h2 id="titre-rayons" className={styles.sectionTitle+" mt-1"}>Barème complet par rayon</h2></div>
    <a className={styles.category} href={pdf}><FileText size={15} aria-hidden="true"/> PDF illustré · 121 pages · 12 Mo</a>
   </div>
   <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
    {sections.map(([title,page])=><li key={page}><a href={sourcePage(page)} className="flex min-h-11 items-center justify-between gap-2 rounded-lg border border-[var(--catalogue-line)] bg-white px-3 py-2 text-sm font-medium hover:border-[var(--catalogue-control)]"><span>{title}</span><ArrowRight size={14} className="shrink-0" aria-hidden="true"/></a></li>)}
   </ul>
   <a className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-semibold underline underline-offset-2" href={textPdf}><FileText size={15} aria-hidden="true"/> Ouvrir la version texte légère</a>
  </section>

  <footer className="mt-8 border-t border-[var(--catalogue-line)] pt-4">
   <p className="max-w-3xl text-sm leading-6 text-[var(--catalogue-muted)]">Ces montants sont des prix de barème fournisseur HT destinés aux officines, pas des prix publics conseillés ni des conditions négociées propres à TR1. Vérifiez prix, quantités, disponibilité et frais applicables avec le fournisseur avant toute commande. Aucune commande ne peut être passée depuis cette page.</p>
   <Link href="/vitrine" className="mt-2 inline-flex min-h-11 items-center gap-2 text-sm font-bold text-[var(--catalogue-ink)]"><ArrowLeft size={16} aria-hidden="true"/> Retour au catalogue TR1</Link>
  </footer>
 </div></main>;
}
