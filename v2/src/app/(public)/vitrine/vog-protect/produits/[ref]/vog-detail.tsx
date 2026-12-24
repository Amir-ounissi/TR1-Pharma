import "server-only";
import {vogAccess,vogPdfs} from "@/lib/catalogue/vog-access";
import {Ean13Barcode} from "@/components/catalogue/ean13-barcode";
import Link from "next/link";
import {notFound} from "next/navigation";
import {ArrowRight,FileText} from "lucide-react";
import {ProductVisualGallery} from "../../../product-visual-gallery";
import styles from "../../../catalogue-design.module.css";
import pages from "../../catalogue-pages.json";
import {vogCurrency,vogProducts,vogSpreadsheet,vogTiers} from "../../catalogue-data";


const bySlug=new Map(vogProducts.map(item=>[item.slug,item]));
const pdfPages:Record<string,number>=pages;
const price=(cents:number)=>vogCurrency.format(cents/100);
export async function VogDetail({token,reference}:{token?:string;reference:string}){
 const access=await vogAccess(token),product=bySlug.get(reference);
 if(!access||!product)notFound();
 const {base:vogHref,documents,back,priced}=access;
 const vogPdf=documents+"/"+vogPdfs.illustrated;
 const vogPdfPage=(page:number)=>vogPdf+"#page="+page;
 const tier=vogTiers[product.ref];
 const pdfPage=pdfPages[product.ref];
 return <main id="contenu" className={styles.page}><div className={styles.shell}>
  <nav aria-label="Fil d’Ariane" className="mb-4 flex flex-wrap gap-2 text-xs font-medium text-[var(--catalogue-muted)]">
   <Link href={back}>Catalogue</Link><span aria-hidden="true">/</span><Link href={vogHref+"#produits-vog"}>Vog Protect</Link><span aria-hidden="true">/</span><span>Fiche produit</span>
  </nav>
  <section className={styles.productGrid}>
   <ProductVisualGallery cover={product.photo} photos={product.gallery} name={product.name} format={null} brand="Vog Protect"/>
   <div className={styles.productCopy}>
    <Link href={vogHref} className={styles.brandTag}>Vog Protect · {product.category==="Accueil"?"Fournitures":product.category}</Link>
    <h1 className={styles.productTitle}>{product.name}</h1>
    <p className={styles.productSpec}>Réf. fournisseur : {product.ref}</p>
    {!token&&priced&&<Link className={styles.primary+" my-3"} href={"/catalogue?marque=vog-protect&q="+encodeURIComponent(product.ref)}>Commander cette référence <ArrowRight size={16}/></Link>}
    {priced?<><div className={styles.shopRetailDetail}>
     {product.price===null?<strong>Tarif à confirmer</strong>:<strong>{price(product.price)} <small>HT</small></strong>}
     <span>Tarif catalogue fournisseur · relevé du 7 décembre 2026</span>
    </div>
    <p className="mt-3 text-sm leading-6 text-[var(--catalogue-muted)]">Ce tarif n’est pas un prix de revente conseillé. Paliers, conditionnement et disponibilité à confirmer auprès du fournisseur.</p>
    <div className="mt-4 flex flex-wrap gap-2">
     <a href={pdfPage?vogPdfPage(pdfPage):vogPdf} className={styles.primary}><FileText size={16} aria-hidden="true"/> {pdfPage?"Voir le barème fournisseur":"Voir le catalogue PDF"}</a>
     <Link href={vogHref+"#conditions-vog"} className={styles.category+" "+styles.brandAction}>Conditions commerciales</Link>
    </div></>:<div className="mt-4"><p className="mb-3 text-sm">Connectez-vous pour consulter le tarif HT et commander par colis.</p><Link className={styles.primary} href="/catalogue/connexion">Me connecter</Link> <Link className="ml-2 text-sm font-bold underline" href="/catalogue/demander-acces">Demander un accès</Link></div>}
   </div>
  </section>
  <section aria-label="Fiche technique" className={styles.productDetails}>
   <div>
    <h2 className="font-bold">Informations professionnelles</h2>
    <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm leading-6">
     
     <dt>Référence</dt><dd>{product.ref}</dd>
     {product.pcb&&<><dt>Colisage (PCB)</dt><dd>{product.pcb}</dd></>}
    </dl>
    {priced&&<a rel="noreferrer" href={vogSpreadsheet} className="mt-2 inline-flex min-h-11 items-center gap-1 text-sm font-semibold underline underline-offset-2">Export public Vog Protect <ArrowRight size={14} aria-hidden="true"/></a>}
    <div className="mt-3"><Ean13Barcode ean={product.ean}/></div>
   </div>
   {priced&&tier&&<div>
    <h2 className="font-bold">Paliers du barème de décembre 2026</h2>
    <p className="mt-1 text-xs leading-5 text-[var(--catalogue-muted)]">Extrait du PDF fournisseur, distinct du tarif catalogue affiché ci-dessus.</p>
    <table className="mt-3 w-full table-fixed text-sm">
     <thead><tr className="border-b border-[var(--catalogue-line)]"><th scope="col" className="py-2 text-left">Unités payantes</th><th scope="col" className="py-2 text-right">Prix unitaire HT</th></tr></thead>
     <tbody>{tier.values.map(([qty,cents])=><tr key={qty} className="border-b border-[var(--catalogue-line)]"><th scope="row" className="py-2 text-left font-medium">{qty}</th><td className="py-2 text-right font-bold">{price(cents)}</td></tr>)}</tbody>
    </table>
    {tier.bonus&&<p className="mt-3 rounded-lg bg-[var(--catalogue-surface)] p-2 text-sm font-medium">{tier.bonus}</p>}
   </div>}
  </section>
 </div></main>;
}
