import {BrandBadges,BrandBenefitNote} from "@/components/catalogue/brand-benefits";
import {vkImplantationOffer} from "@/lib/catalogue/restricted-trade-rules";
import {brandTerms} from "@/lib/catalogue/implantation";
import {VkPack,BasketLink} from "../../basket-controls";
import ui from "../../order.module.css";
import {BuyerGuide} from "./buyer-guide";
import {TikTokVisibility} from "@/components/catalogue/tiktok-visibility";
import type {Metadata} from "next";
import Link from "next/link";
import {notFound} from "next/navigation";
import {ArrowLeft,ArrowRight,ArrowUpRight} from "lucide-react";
import {createServerSupabase} from "@/lib/supabase/server";
import {BrandHero} from "../../brand-visuals";
import {ImplantationLink} from "../../implantation-link";
import {BrandProductTable,type CatalogueProduct} from "./brand-product-table";
import {sanitizePublicProduct} from "@/lib/public-catalogue";
import {brandEditorial} from "@/lib/brand-editorial";
import styles from "../../catalogue-design.module.css";

type Brand={id:string;name:string;slug:string;description:string|null};
const discoveryOnly = new Set(["mel-uniq","mayilor"]);

type RawProduct=CatalogueProduct&{brand_slug:string;retail_ttc?:number|string|null};
type PublicCatalogue={brands?:Brand[];products?:RawProduct[]};
const profiles:Record<string,{origin:string;segment:string;story:string;interest:string;site:string;theme:string}> = {
 "mel-uniq":{origin:"France",segment:"Dermocosmétique · Soins du visage",story:"Quatre soins du visage conçus pour les peaux riches en mélanine, du nettoyage à l’hydratation, avec le duo sérum et poudre comme geste signature.",interest:"Présenter une routine courte pour les besoins d’éclat et d’uniformité du teint.",site:"https://meluniq.com/",theme:"from-[#662c42] to-[#eddce1]"},
 mayilor:{origin:"France",segment:"Capillaire · Cheveux texturés",story:"Shampoing, crème coiffante et masque en sticks rechargeables. Des soins solides pour cheveux ondulés, bouclés, frisés et crépus.",interest:"Installer un rituel facile à expliquer au rayon des soins capillaires.",site:"https://www.mayilor.com/",theme:"from-[#325c54] to-[#eddfcb]"},
 "beauty-of-joseon":{origin:"Corée du Sud",segment:"K-beauty · Rituels visage",story:"Beauty of Joseon revisite le Hanbang, héritage coréen des ingrédients végétaux, dans des soins contemporains. Le riz, le ginseng et les routines quotidiennes structurent son univers.",interest:"Construire un rayon K-beauty lisible autour du nettoyage, des sérums, de l'hydratation et de la protection solaire.",site:"https://beautyofjoseon.com/pages/about-beauty-of-joseon",theme:"from-[#6d473e] to-[#e7c9b5]"},
 biodance:{origin:"Corée du Sud",segment:"K-beauty · Masques & soins",story:"Biodance est née de l'expérience de sa fondatrice Mihwa dans l'univers de la beauté coréenne. La marque a développé son identité autour des masques hydrogel et de l'expérience d'application.",interest:"Développer un espace masques et soins complémentaires, avec des formats découverte et des achats d'impulsion.",site:"https://biodance.com/pages/our-story-mihwa",theme:"from-[#365e65] to-[#dce8e4]"},
 "dr-althea":{origin:"Corée du Sud",segment:"K-beauty · Dermocosmétique",story:"Dr. Althea développe un univers de soins orienté vers les peaux sensibles et le confort cutané. Sa philosophie associe recherche cosmétique et formules destinées aux routines quotidiennes.",interest:"Proposer une alternative K-beauty dans les rayons hydratation et soins ciblés, avec un conseil adapté aux besoins de la peau.",site:"https://doctoraltheaglobal.com/pages/about-us",theme:"from-[#55435d] to-[#e7dce9]"},
 medicube:{origin:"Corée du Sud",segment:"K-beauty · Soins ciblés",story:"Medicube associe soins cosmétiques et technologies de beauté. La marque construit ses gammes autour de préoccupations spécifiques de la peau et de routines ciblées.",interest:"Structurer le rayon par besoins et formats : nettoyants, pads, sérums, crèmes et masques selon l'assortiment disponible.",site:"https://medicube.us/fr/pages/brandstory",theme:"from-[#6d3439] to-[#ead6d7]"},
 cosrx:{origin:"Corée du Sud",segment:"K-beauty · Soins visage",story:"COSRX développe des routines de soins centrées sur les besoins de la peau. Son univers s'organise autour de familles d'ingrédients et de produits ciblés, dont les soins à la mucine d'escargot.",interest:"Composer une offre de routines courtes ou complètes selon le positionnement du rayon et la clientèle.",site:"https://www.cosrx.com/pages/about-us-old",theme:"from-[#5d5947] to-[#e7dfcb]"},
 bloomster:{origin:"France",segment:"Micronutrition · Champignons",story:"Bloomster est née d'une approche de la micronutrition inspirée des usages traditionnels des champignons et des connaissances nutritionnelles contemporaines.",interest:"Créer un espace dédié aux champignons et compléter une offre existante de micronutrition.",site:"https://www.bloomster.fr/notre-naissance/",theme:"from-[#294b3c] to-[#dce5d9]"},
 vitalora:{origin:"France",segment:"Micronutrition · Essentiels",story:"Vitalora est née d'une volonté de rendre la micronutrition plus lisible, avec des formules organisées autour des besoins du quotidien et un positionnement axé sur la transparence.",interest:"Construire un assortiment d'essentiels, élargissable par besoins, et étudier la rentabilité selon les quantités.",site:"https://vitalora.fr/la-marque",theme:"from-[#414b39] to-[#e2e6d2]"},
 noto:{origin:"France",segment:"Bien-être · Soins",story:"NŌTO fait partie de l'univers Althesia Pharma. La marque s'intéresse à différents besoins du quotidien, notamment le bien-être et le sommeil.",interest:"Identifier les références adaptées au rayon bien-être et retenir les produits dont le statut de commercialisation permet une implantation.",site:"https://althesiapharma.com/marques",theme:"from-[#2c5149] to-[#d9e7dc]"},
 "vk-swiss":{origin:"Suisse",segment:"Compléments · Ayurveda",story:"VK Swiss associe des plantes issues de la tradition ayurvédique à du ghee produit en Suisse. La marque a construit son concept autour de cette association.",interest:"Différencier un rayon compléments alimentaires avec une approche inspirée de l'Ayurveda, à accompagner par le conseil officinal.",site:"https://www.vk-swiss.ch/",theme:"from-[#514630] to-[#eee2c6]"},
};
export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{
 const {slug}=await params;return {title:(profiles[slug]?.segment||"Catalogue professionnel")+" | TR1 PHARMA",description:"Découvrez la marque, son assortiment et nos conseils de référencement. Préparez votre implantation officinale."};
}
export default async function BrandCataloguePage({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;const db=await createServerSupabase();if(!db)throw new Error("Catalogue indisponible.");
 const {data,error}=await db.rpc("public_catalogue_data");if(error)throw new Error("Catalogue indisponible.");
 const catalogue=(data as PublicCatalogue|null)??{};const brand=(catalogue.brands??[]).find(x=>x.slug===slug);if(!brand)notFound();
 const rawProducts=(catalogue.products??[]).filter(p=>p.brand_slug===slug);
 const products:CatalogueProduct[]=rawProducts.map(sanitizePublicProduct);
 const profile=profiles[slug]??{origin:"",segment:"Catalogue professionnel",story:brand.description||"Découvrez la marque.",interest:"Étudiez votre assortiment avec TR1 PHARMA.",site:"",theme:"from-[#334c58] to-[#e3e9e7]"};
 const editorial=brandEditorial[slug];
 const families=[...new Set(products.map(p=>p.category).filter((c):c is string=>Boolean(c)))].sort((a,b)=>a.localeCompare(b,"fr"));
 return <main id="contenu" className={styles.page+" min-h-screen"}>
 <div className={styles.shell}>
 <Link href="/vitrine/officines" className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-[var(--catalogue-muted)]"><ArrowLeft size={16}/> Toutes les marques</Link>
 <section className={styles.brandMasthead+" mt-3"} aria-labelledby="tr1-brand-title">
  <div className={styles.brandMastheadCopy}>
    <p className={styles.brandTag}>{[profile.origin,profile.segment].filter(Boolean).join(" · ")}</p>
    <h1 id="tr1-brand-title" className={styles.brandMastheadTitle}>{brand.name}</h1>
    <BrandBadges slug={slug}/>
    <p className="mt-3 max-w-xl text-sm leading-6 text-[var(--catalogue-muted)]">{profile.story}</p>
    <div className="mt-4 flex flex-wrap items-center gap-2.5">
      <a href="#assortiment" className={styles.category+" "+styles.brandAction}>Voir les {products.length} références <ArrowRight size={15} aria-hidden="true"/></a>
      {discoveryOnly.has(slug)?<ImplantationLink slug={slug} className={styles.primary}/>:<a href="#conditions" className={styles.primary}>Conditions d’implantation</a>}
    </div>
    {discoveryOnly.has(slug)&&<p className="mt-3 text-xs font-semibold text-[var(--catalogue-muted)]">Présentation de gamme · disponibilité professionnelle sur demande</p>}
  </div>
  <div className={styles.brandMastheadPhoto}><BrandHero slug={brand.slug} name={brand.name} priority/></div>
 </section>
 <section id="conditions" className={ui.conditions+" "+styles.sectionAnchor}>
  <div><h2 className={styles.brandTag}>Conditions d’implantation</h2><strong className="mt-1">{brandTerms(slug)[0]}</strong><p>{brandTerms(slug)[1]}</p>
   <BrandBenefitNote slug={slug}/>
   <p>{discoveryOnly.has(slug)?"La disponibilité de la gamme est à confirmer.":"Sélectionnez les quantités ci-dessous. TR1 vérifie le tarif et la disponibilité avant votre accord définitif."}</p></div>
  {slug==="vk-swiss"&&<VkPack ids={vkImplantationOffer(products.filter(i=>i.requestable===true)).productIds}/>}
  <Link href="/catalogue/connexion">Consulter mes tarifs HT</Link>
 </section>
 <BasketLink floating/>
 <BuyerGuide slug={slug} products={products}/>
 <nav className={styles.brandTabs} aria-label="Sur cette page">
  <a href="#assortiment" className={styles.category}>Les produits</a>
  {editorial&&<a href="#univers-marque" className={styles.category}>L’univers de la marque</a>}
  {profile.site&&<a href={profile.site} target="_blank" rel="noopener noreferrer" className={styles.category}>Site officiel <ArrowUpRight size={14} aria-hidden="true"/></a>}
 </nav>
 <section id="assortiment" className={styles.sectionAnchor+" mt-8"}><div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-widest text-[var(--catalogue-accent-text)]">Votre assortiment</p><h2 className={styles.sectionTitle+" mt-2"}>Découvrir la gamme</h2><p className="mt-2 text-sm text-[var(--catalogue-muted)]">{products.length} références · {discoveryOnly.has(slug)?"Disponibilité professionnelle sur demande.":"Ajoutez les produits au panier pour préparer votre commande."}</p></div></div>
 <BrandProductTable brandName={brand.name} products={products} slug={slug}/></section>
 {editorial&&<section id="univers-marque" aria-labelledby="tr1-editorial-title" className={styles.sectionAnchor+" mt-8 rounded-[26px] border border-[var(--catalogue-line)] bg-white p-5 sm:p-8"}>
  <p className="text-xs font-bold uppercase tracking-widest text-[var(--catalogue-accent-text)]">Comprendre la gamme</p>
  <h2 id="tr1-editorial-title" className="mt-2 text-2xl font-semibold tracking-tight text-[var(--catalogue-ink)] sm:text-3xl">{editorial.title}</h2>
  <p className="mt-3 max-w-3xl text-sm leading-6 text-[var(--catalogue-muted)]">{editorial.intro}</p>
  <div className="mt-5 grid gap-3 md:grid-cols-3">{editorial.steps.map((step,i)=><div key={step.title} className="rounded-2xl bg-[var(--catalogue-surface)] p-4"><p className="text-xs font-bold text-[var(--catalogue-muted)]">0{i+1}</p><h3 className="mt-1 font-bold text-[var(--catalogue-ink)]">{step.title}</h3><p className="mt-2 text-sm leading-6 text-[var(--catalogue-muted)]">{step.text}</p></div>)}</div>
  <div className="mt-5 rounded-2xl border border-[var(--catalogue-line)] bg-[var(--catalogue-media)] p-4"><h3 className="font-bold text-[var(--catalogue-ink)]">Pour votre officine</h3><p className="mt-1 text-sm leading-6 text-[var(--catalogue-muted)]">{editorial.counter}</p></div>
  {editorial.media&&<div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{editorial.media.map(media=><figure key={media.src} className="overflow-hidden rounded-2xl border border-[var(--catalogue-line)] bg-[var(--catalogue-media)]"><a href={media.src} target="_blank" rel="noopener noreferrer" aria-label={"Agrandir : "+media.alt} className="block h-64 bg-[var(--catalogue-media)] p-3"><img src={media.src} alt={media.alt} loading="lazy" decoding="async" className="h-full w-full object-contain"/></a><figcaption className="p-3 text-xs leading-5 text-[var(--catalogue-muted)]">{media.caption}</figcaption></figure>)}</div>}
  <a href={editorial.source} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-bold text-[var(--catalogue-link)] underline underline-offset-4">{editorial.sourceLabel}<ArrowUpRight size={14} aria-hidden="true"/></a>
 </section>}
 <details className="mt-8 rounded-2xl border border-[var(--catalogue-line)] bg-white p-5"><summary className="cursor-pointer text-base font-semibold">À propos de la marque</summary><section className="mt-5 rounded-2xl bg-white"><h2 className="text-lg font-extrabold">Pourquoi référencer cette marque ?</h2><p className="mt-2 text-sm leading-6 text-[var(--catalogue-muted)]">{profile.interest}</p>{families.length>0&&<div className="mt-4"><p className="text-xs font-bold text-[var(--catalogue-muted)]">Familles de produits ({families.length})</p><div className="mt-2 flex flex-wrap gap-2">{families.map(f=><span key={f} className="rounded-lg bg-[var(--catalogue-surface)] px-3 py-1.5 text-xs text-[var(--catalogue-link)]">{f}</span>)}</div></div>}<p className="mt-3 text-xs leading-5 text-[var(--catalogue-muted)]">TR1 PHARMA vous accompagne dans le choix de l’assortiment et les conditions de référencement. La marque confirme les tarifs, la disponibilité, la facturation et la livraison.</p></section></details>
 <TikTokVisibility slug={slug} brandName={brand.name}/>
 <section className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[var(--catalogue-surface)] p-6"><div><h2 className="text-lg font-bold">Besoin d’un assortiment adapté à votre officine ?</h2><p className="mt-2 text-sm text-[var(--catalogue-muted)]">Demandez une étude sans engagement, même sans sélection de produits.</p></div><ImplantationLink slug={slug} className={styles.primary}/></section>
 </div></main>;
}
