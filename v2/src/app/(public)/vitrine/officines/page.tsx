import {BrandBadges} from "@/components/catalogue/brand-benefits";
import {brandBenefits,rebateDescription} from "@/lib/catalogue/brand-benefits";
import Link from "next/link";
import {ArrowRight,LockKeyhole} from "lucide-react";
import {createServerSupabase} from "@/lib/supabase/server";
import {brandTerms,introductionOnly} from "@/lib/catalogue/implantation";
import {shareCodePattern} from "@/lib/public-catalogue-links";
import {catalogueUniverses,catalogueUniverseFor,profiles,isCatalogueUniverse} from "../catalogue-universes";
import {BrandHero} from "../brand-visuals";
import {VogBrandCard} from "../vog-protect/vog-brand-card";
import {PublicShareSource} from "../public-share-source";
import {BasketLink} from "../basket-controls";
import styles from "../catalogue-design.module.css";
import ui from "../order.module.css";

export const metadata={title:"Catalogue officines • TR1 PHARMA",description:"Marques, conditions d’implantation et commandes en pharmacie. Sélectionnez vos produits et transmettez votre demande à TR1 PHARMA.",robots:{index:false,follow:false}};
export const dynamic="force-dynamic";
type Directory={brands?:{slug:string;name:string}[];products?:{brand_slug:string}[]};
const priority=["vk-swiss","beauty-of-joseon","biodance","dr-althea","vitalora","bloomster","medicube","cosrx","noto","mel-uniq","mayilor"];
export default async function Officines({searchParams}:{searchParams:Promise<{univers?:string;lien?:string}>}){
 const params=await searchParams;
 const filter=isCatalogueUniverse(params.univers)?params.univers:"";
 const code=typeof params.lien==="string"&&shareCodePattern.test(params.lien)?params.lien:"";
 const db=await createServerSupabase();
 const result=db?await db.rpc("public_catalogue_data"):null;
 const data=result?.data as Directory|null;
 if(result?.error||!data?.brands?.length)return <main id="contenu" className={styles.shell}><h1 className={styles.sectionTitle}>Catalogue momentanément indisponible</h1><p className="mt-4"><Link className="underline" href="/vitrine/officines">Réessayer</Link> ou <Link href="/catalogue/demander-acces" className="underline">demander un accès officine</Link>.</p></main>;
 const count=(slug:string)=>data.products?.filter(p=>p.brand_slug===slug).length??0;
 const brands=data.brands.filter(b=>!filter||catalogueUniverseFor(b.slug)===filter).sort((a,b)=>(priority.indexOf(a.slug)>>>0)-(priority.indexOf(b.slug)>>>0));
 return <main id="contenu" className={styles.page}><div className={styles.shell}>
  <PublicShareSource initialCode={code} completed={false}/>
  <div className={ui.intro}>
   <div><p className={styles.brandTag}>Catalogue officines · TR1 PHARMA</p>
   <h1>Marques et implantations</h1>
   <p>Découvrez les gammes et leurs conditions d’implantation. Pour voir les tarifs d’achat HT, connectez-vous à votre compte pro ou ouvrez le lien privé reçu de TR1.</p></div>
   <div className={ui.access}><Link href="/catalogue/connexion"><LockKeyhole size={16}/> Accès pro · Voir les tarifs HT</Link>
   <Link href="/catalogue/demander-acces">Demander un accès pro <ArrowRight size={15}/></Link></div>
  </div>
  <nav className={ui.filters} aria-label="Filtrer les marques">
   {[{value:"",label:"Toutes les marques"},...catalogueUniverses].map(u=><Link className={styles.category} aria-current={filter===u.value?"true":undefined} key={u.value} href={"/vitrine/officines"+(u.value?"?univers="+u.value:"")}>{u.label}{!u.value?" ("+(data.brands!.length+1)+")":""}</Link>)}
  </nav>
  <div className={styles.brandGrid+" "+ui.ranges}>
   {brands.map((b,index)=>{
    const [label,details]=brandTerms(b.slug);
    const profile=profiles[b.slug];
    return <article key={b.slug} className={styles.brandCard+" group"}>
     <Link href={"/vitrine/brands/"+b.slug} aria-label={"Découvrir "+b.name} className={styles.brandPicture+" "+ui.photo}><BrandHero name={b.name} slug={b.slug} priority={index<2}/></Link>
     <div className={styles.brandCardCopy}>
       <p className={styles.brandTag}>{profile?.segment??"Sélection officinale"}</p>
       <h2 className={styles.brandName}><Link href={"/vitrine/brands/"+b.slug}>{b.name}</Link></h2>
       <p className={styles.brandDescription}>{profile?.focus}</p>
       <BrandBadges slug={b.slug}/>
       <div className={ui.term}><strong>{label}</strong><p>{details}</p></div>
       <Link className={ui.cta} href={"/vitrine/brands/"+b.slug+(introductionOnly(b.slug)?"":b.slug==="vk-swiss"?"#conditions":"#assortiment")}>
         {introductionOnly(b.slug)?"Découvrir la gamme":"Choisir mes produits"} · {count(b.slug)} réf. <ArrowRight size={16}/>
       </Link>
     </div>
    </article>
   })}
   {(!filter||filter==="supplies")&&<VogBrandCard/>}
  </div>
  <section className={ui.foot}><div><h2 className={styles.panelTitle+" text-xl"}>Besoin d’aide pour une première implantation ?</h2>
   <p className="mt-2 text-sm">Précisez les marques qui vous intéressent et le nombre de places disponibles en rayon.</p></div>
   <Link className={styles.primary} href="/vitrine#contact">Demander une proposition <ArrowRight size={16}/></Link></section>
  <p className="text-sm leading-6 text-[var(--catalogue-muted)]">{brands.some(b=>brandBenefits(b.slug)?.animation)&&"Animation et formation sur demande, selon l’implantation. "}{brands.some(b=>brandBenefits(b.slug)?.rfa==="pack")&&<>{rebateDescription("pack")} </>}Le franco correspond au seuil de livraison offerte. Les prix de vente TTC affichés en vitrine sont des repères pour le rayon. TR1 vous confirme les tarifs HT, les frais de port et les disponibilités avant votre accord définitif.</p>
  <BasketLink floating/>
 </div></main>;
}
