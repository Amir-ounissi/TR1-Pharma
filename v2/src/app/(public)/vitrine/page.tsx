import type {Metadata} from "next";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Leaf,
  PackageCheck,
  Sparkles,
} from "lucide-react";
import {createServerSupabase} from "@/lib/supabase/server";
import {submitBrandInterest} from "./actions";
import {BrandMultiSelect} from "./brand-multi-select";
import {implantationLabel} from "./implantation-link";
import {PublicShareSource} from "./public-share-source";
import {publicCatalogueUrl,shareCodePattern} from "@/lib/public-catalogue-links";
import {BrandHero} from "./brand-visuals";
import {ProductImage} from "./product-image";
import type {ShopProduct} from "./shop-header";
import {sanitizePublicProduct} from "@/lib/public-catalogue";
import {catalogueUniverses,catalogueUniverseFor,profiles} from "./catalogue-universes";
import {ShopProductGrid} from "./produits/products-grid";
import styles from "./catalogue-design.module.css";

export const metadata:Metadata={
  title:"Catalogue marques & implantations officinales | TR1 PHARMA",
  alternates:{canonical:publicCatalogueUrl},
  description:"Explorez une sélection de marques à développer en pharmacie. TR1 PHARMA vous accompagne dans vos projets de référencement et d'implantation.",
};

type Brand={id:string;name:string;slug:string;description:string|null};
type RawShopProduct=ShopProduct&{retail_ttc?:number|string|null};

function BrandIcon({kind}:{kind:"beauty"|"nutrition"|"wellness"}){
  if(kind==="beauty")return <Sparkles size={18} strokeWidth={1.8}/>;
  if(kind==="wellness")return <Leaf size={18} strokeWidth={1.8}/>;
  return <PackageCheck size={18} strokeWidth={1.8}/>;
}

export default async function Vitrine({
  searchParams,
}:{
  searchParams:Promise<{marque?:string;marques?:string;envoye?:string;erreur?:string;projet?:string;univers?:string;selection?:string;references?:string;lien?:string}>
}){
  const db=await createServerSupabase();
  if(!db)throw new Error("Vitrine indisponible.");
  const [{data,error},params]=await Promise.all([
    db.rpc("public_catalogue_data"),
    searchParams,
  ]);
  if(error)throw new Error("Impossible de charger les marques.");
  const rawBrands=((data as {brands?:Brand[]}|null)?.brands??[]);
  const brands:Brand[]=rawBrands.map(b=>({id:b.id,name:b.name,slug:b.slug,description:b.description}));
  const rawProducts=((data as {products?:RawShopProduct[]}|null)?.products??[]);
  const products:ShopProduct[]=rawProducts.map(sanitizePublicProduct);
  const rawSlugList=params.marques??params.marque;
  const requestedSlugs=typeof rawSlugList==="string"?rawSlugList.slice(0,2000).split(",").slice(0,20).map(slug=>slug.trim()).filter(Boolean):[];
  const filteredBrands=brands.filter(b=>!params.univers||catalogueUniverseFor(b.slug)===params.univers);
  const productsByBrand=new Map<string,ShopProduct[]>();
  for(const product of products){
    const range=productsByBrand.get(product.brand_slug);
    if(range)range.push(product);
    else productsByBrand.set(product.brand_slug,[product]);
  }
  const shelfOrder=["beauty-of-joseon","vitalora","biodance","mel-uniq","medicube","mayilor","bloomster","vk-swiss"];
  const shelf=[...new Set([...shelfOrder,...brands.map(brand=>brand.slug)])].flatMap(slug=>{
    const candidates=(productsByBrand.get(slug)??[]).filter(product=>product.image_url);
    const candidate=candidates.find(product=>slug==="beauty-of-joseon"&&product.ean==="8809782555508")??candidates.find(product=>product.requestable!==false)??candidates[0];
    return candidate?[candidate]:[];
  }).slice(0,8);
  const brandNames=Object.fromEntries(brands.map(brand=>[brand.slug,brand.name]));
  const initialShareCode=typeof params.lien==="string"&&shareCodePattern.test(params.lien)?params.lien:"";
  const requestedReferences=typeof params.references==="string"?params.references.slice(0,800).split(",").slice(0,20):[];
  const validReferences=[...new Set(requestedReferences)].filter(id=>products.some(product=>product.id===id));
  const initialSlugs=[...new Set([...requestedSlugs,...products.filter(product=>validReferences.includes(product.id)).map(product=>product.brand_slug)])].filter(slug=>brands.some(b=>b.slug===slug));
  const referenceOptions=products.map(product=>({id:product.id,name:product.name,brand:product.brand_slug,format:product.format,ean:product.ean}));

  const universeLinks=[{value:"",label:"Toutes les marques",kind:undefined},...catalogueUniverses];
  return <main id="contenu" className={styles.page}>
    <div className={styles.shell}>
      {!params.univers&&<>
        <section className={styles.shopHero} aria-labelledby="tr1-catalogue-title">
          <div className={styles.shopHeroCopy}>
            <p className={styles.heroKicker}>TR1 PHARMA · Catalogue officinal</p>
            <h1 id="tr1-catalogue-title" className={styles.shopHeroTitle}>Les gammes qui ont leur place <em>dans votre officine.</em></h1>
            <p className={styles.shopHeroDescription}>Découvrez les produits sans compte. Demandez les conditions d’implantation des gammes qui vous intéressent.</p>
            <div className={styles.shopHeroActions}>
              <Link href="/vitrine/produits" className={styles.primary}>Voir tous les produits <ArrowRight size={16} aria-hidden="true"/></Link>
              <a href="#marques" className={styles.secondary}>Explorer les marques</a>
            </div>
          </div>
          <div className={styles.shopHeroVisual}>
            <BrandHero slug="beauty-of-joseon" name="Beauty of Joseon" priority/>
            <Link className={styles.imageLabel} href="/vitrine/brands/beauty-of-joseon">Beauty of Joseon <ArrowRight size={15} aria-hidden="true"/></Link>
          </div>
        </section>
        <nav className={styles.shopUniverses} aria-label="Explorer les produits par univers">
          {catalogueUniverses.map(universe=><Link className={styles.shopUniverse} key={universe.value} href={"/vitrine/produits?univers="+universe.value}>
            <span className={styles.shopUniverseIcon} aria-hidden="true"><BrandIcon kind={universe.kind}/></span>
            <span><strong>{universe.label}</strong><small>{universe.hint}</small></span>
            <ArrowRight className={styles.shopUniverseArrow} size={16} aria-hidden="true"/>
          </Link>)}
        </nav>
        {shelf.length>0&&<section id="produits" className={styles.sectionAnchor+" mb-12 sm:mb-16"} aria-labelledby="tr1-shelf-title">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2 sm:mb-5">
            <div><p className={styles.brandTag}>À découvrir en rayon</p><h2 id="tr1-shelf-title" className={styles.sectionTitle+" mt-1"}>La sélection TR1</h2></div>
            <Link href="/vitrine/produits" className="inline-flex min-h-11 items-center gap-1 text-xs font-bold text-[#264b3a] sm:text-sm">Tous les produits <ArrowRight size={15} aria-hidden="true"/></Link>
          </div>
          <ShopProductGrid products={shelf} brandNames={brandNames}/>
        </section>}
      </>}
      <section id="marques" className={styles.sectionAnchor+" pt-5 sm:pt-8"} aria-labelledby="tr1-marques-title">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="mb-2 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#7b523c]">Catalogue multimarque</p>
            {params.univers?<h1 id="tr1-marques-title" className={styles.sectionTitle}>{universeLinks.find(u=>u.value===params.univers)?.label??"Les marques"}</h1>:<h2 id="tr1-marques-title" className={styles.sectionTitle}>Les marques</h2>}
          </div>
          <span className="text-xs font-semibold text-[#52675a]">{filteredBrands.length} {filteredBrands.length===1?"marque":"marques"}</span>
        </div>
        <nav className={styles.categories+" mb-5 mt-4"} aria-label="Filtrer les marques">
          {universeLinks.map(({value,label,kind})=><Link key={value} aria-current={(params.univers||"")===value?"true":undefined} href={"/vitrine"+(value?"?univers="+value:"")+"#marques"} className={styles.category}>{kind&&<BrandIcon kind={kind}/>}{label}</Link>)}
        </nav>
        <div className={styles.brandGrid}>
          {filteredBrands.map(brand=>{
            const range=productsByBrand.get(brand.slug)??[];
            const count=range.length;
            const photos=new Set<string>();
            const preview:ShopProduct[]=[];
            for(const product of range){
              if(!product.image_url||photos.has(product.image_url))continue;
              photos.add(product.image_url);
              preview.push(product);
              if(preview.length===2)break;
            }
            const profile=profiles[brand.slug]??{segment:"Sélection officinale",focus:"Marque présentée par TR1 PHARMA",tone:"from-[#dce4e3] to-[#f7f5ef]"};
            return <Link key={brand.id} href={"/vitrine/brands/"+brand.slug} aria-label={"Voir la gamme "+brand.name} aria-describedby={preview.length?"apercu-"+brand.slug:undefined} className={"group "+styles.brandCard}>
              <div className={styles.brandPicture+" bg-gradient-to-br "+profile.tone}><BrandHero slug={brand.slug} name={brand.name}/></div>
              <div className={styles.brandCardCopy}>
                <p className={styles.brandTag}>{profile.segment.split(" · ")[0]}</p>
                <h3 className={styles.brandName}>{brand.name}</h3>
                <p className={styles.brandDescription}>{profile.focus}</p>
                {preview.length>0&&<div id={"apercu-"+brand.slug} className="mt-3 mb-2 border-t border-[#e9e9df] pt-2">
                  <p className="mb-1.5 text-[10px] font-semibold text-[#52675a]">Dans cette gamme</p>
                  <ul className="grid gap-1">
                    {preview.map(product=><li key={product.id} className="flex min-w-0 items-center gap-1.5">
                      <span aria-hidden="true" className="block h-8 w-8 shrink-0 overflow-hidden rounded-md bg-[#f5f3ee]"><ProductImage src={product.image_url} name={product.name} compact className="h-full w-full object-contain p-0.5"/></span>
                      <span className="line-clamp-2 min-w-0 break-words text-[11px] leading-tight text-[#3d574a]">{product.name}</span>
                    </li>)}
                  </ul>
                </div>}
                <span className={styles.brandMeta}><span>{count} {count===1?"référence":"références"}</span><span className="flex items-center gap-1 text-[10px] sm:gap-2 sm:text-xs"><span>Voir la gamme</span><ArrowRight size={13} className="shrink-0" aria-hidden="true"/></span></span>
              </div>
            </Link>;
          })}
        </div>
        {!filteredBrands.length&&<p className="rounded-xl border bg-white p-5 text-sm">Aucune marque dans cet univers. Choisissez un autre filtre.</p>}
      </section>
      <section className="mt-10 mb-8 grid items-center gap-4 rounded-2xl border border-[#dce3d6] bg-[#edf1e8] p-5 sm:grid-cols-[1fr_auto] sm:p-8" aria-labelledby="tr1-service">
        <div>
          <p className={styles.brandTag}>Accompagnement officinal</p>
          <h2 id="tr1-service" className="mt-2 font-serif text-2xl text-[#1b3a31] sm:text-3xl">Du sell-in au sell-out, un partenaire qui reste.</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#43574f]">TR1 vous aide à choisir vos gammes et à les développer après l’implantation : formation d’équipe, mise en rayon et suivi des ventes.</p>
        </div>
        <a href="#contact" className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-[#264b3a]">{implantationLabel} <ArrowRight size={16} aria-hidden="true"/></a>
      </section>

      <section aria-labelledby="partner-vitrine" className="mb-8 grid items-center gap-5 rounded-[26px] bg-[#284639] p-6 text-white sm:grid-cols-[1fr_auto] sm:p-9">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#e7c9a4]">TR1 Partner · Programme pilote</p>
          <h2 id="partner-vitrine" className="mt-2 font-serif text-3xl">L’implantation n’est que le début.</h2>
          <p className="mt-3 max-w-xl text-sm leading-6 text-[#edf1ea]">Un point sur les premières ventes, une formation chaque trimestre et des avantages réservés aux gammes réellement travaillées, selon le plan convenu.</p>
        </div>
        <Link href="/partenaires" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#f3e7d7] px-5 py-3 text-sm font-bold text-[#284639]">Découvrir TR1 Partner <ArrowRight size={17} aria-hidden="true" /></Link>
      </section>

      <section id="contact" className={styles.sectionAnchor+" overflow-hidden rounded-[28px] border border-[#e0e3df] bg-white shadow-[0_16px_48px_rgba(20,41,65,0.07)]"}>
        <div className="relative overflow-hidden bg-[#142941] px-6 py-8 text-white sm:px-10 sm:py-10">
          <div aria-hidden="true" className="absolute -right-10 -top-24 h-64 w-64 rounded-full border border-white/10"/>
          <div className="relative flex flex-wrap items-end justify-between gap-5">
            <div className="max-w-2xl">
              <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#efc39b]">On en parle ?</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-[-0.035em] sm:text-4xl">Demandez vos conditions d’implantation.</h2>
              <p className="mt-3 max-w-xl text-sm leading-7 text-white/75">Indiquez les marques ou références qui vous intéressent. TR1 vous communiquera les conditions applicables et le lien pro de votre officine. Aucun achat n’est engagé.</p>
            </div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-white/85"><BadgeCheck size={15} className="text-[#efc39b]"/> Demande sans engagement</span>
          </div>
        </div>

        <form action={submitBrandInterest} className="p-6 sm:p-10">
          <PublicShareSource initialCode={initialShareCode} completed={params.envoye==="1"}/>
          {params.envoye&&<p role="status" className="mb-6 rounded-xl border border-green-200 bg-green-50 p-4 text-sm font-semibold text-green-800">Votre demande a bien été enregistrée. TR1 reprendra contact avec vous.</p>}
          {params.erreur&&<p role="alert" className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">La demande n’a pas pu être enregistrée. Vérifiez les marques sélectionnées et les coordonnées saisies.</p>}

          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#a66a43]">Étape 1</p>
              <h3 className="mt-1 text-xl font-extrabold text-[#142941]">Quelles marques souhaitez-vous développer ?</h3>
            </div>
            <span className="rounded-full bg-[#f4f2ec] px-3 py-1.5 text-[10px] font-bold text-[#6c7c82]">Plusieurs choix possibles</span>
          </div>
          <p className="mt-3 text-sm leading-6 text-[#536b79]">Choisissez une ou plusieurs marques. Vous pouvez préciser les références qui vous intéressent, sans fixer de quantités.</p>
          <BrandMultiSelect key={initialSlugs.join(",")+":"+validReferences.join(",")} brands={brands} initialSlugs={initialSlugs} products={referenceOptions} initialProductIds={validReferences}/>

          <div className="mt-9 border-t border-[#eceeea] pt-7">
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#a66a43]">Étape 2</p>
              <h3 className="mt-1 text-xl font-extrabold text-[#142941]">Vos coordonnées professionnelles</h3>
              <p className="mt-2 text-xs leading-5 text-[#7a888e]">Pour que nous puissions vous recontacter et préparer un échange utile.</p>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {[
                ["pharmacy_name","Nom de la pharmacie","organization"],
                ["city","Ville","address-level2"],
                ["contact_name","Votre nom","name"],
                ["email","E-mail professionnel","email"],
              ].map(([name,label,auto])=><label key={name} className="grid gap-2 text-xs font-bold text-[#536b79]">
                {label}
                <input name={name} type={name==="email"?"email":"text"} autoComplete={auto} minLength={2} maxLength={name==="email"?254:180} required placeholder={name==="pharmacy_name"?"Ex. : Pharmacie du Centre":name==="city"?"Ex. : Aix-en-Provence":name==="contact_name"?"Prénom et nom":"nom@pharmacie.fr"} className="min-h-12 rounded-xl border border-[#d9e0df] bg-[#fdfdfb] px-4 text-sm font-medium text-[#142941] outline-none transition placeholder:text-[#aab2b2] focus:border-[#587c89] focus:bg-white focus:ring-4 focus:ring-[#587c89]/10"/>
              </label>)}
              <label className="grid gap-2 text-xs font-bold text-[#536b79] sm:col-span-2">
                Votre projet <span className="font-normal text-[#87949b]">(facultatif)</span>
                <textarea name="note" rows={4} defaultValue={typeof params.projet==="string"?params.projet.slice(0,40000):""} maxLength={40000} placeholder="Ex. : premières gammes, extension du rayon, demande de rendez-vous…" className="rounded-xl border border-[#d9e0df] bg-[#fdfdfb] px-4 py-3 text-sm font-medium text-[#142941] focus:border-[#587c89] focus:bg-white"/>
              </label>
            </div>
            <div aria-hidden="true" className="absolute -left-[10000px]"><input name="website" tabIndex={-1} autoComplete="off"/></div>
            <div className="mt-7 flex flex-wrap items-center justify-between gap-4">
              <p className="max-w-lg text-[11px] leading-5 text-[#7a8990]">Vos coordonnées sont utilisées pour traiter votre demande. Si vous êtes passé par un lien de présentation, la demande peut être rattachée à ce lien. Aucun engagement de commande n’est créé. <Link href="/politique-de-confidentialite" className="font-semibold underline underline-offset-2">Confidentialité</Link>.</p>
              <button className="inline-flex min-h-12 items-center justify-center gap-3 rounded-full bg-[#e9bd94] px-7 py-3 text-sm font-extrabold text-[#142941] shadow-sm transition hover:-translate-y-0.5 hover:bg-[#f1cda9]">
                {implantationLabel} <ArrowRight size={17} aria-hidden="true"/>
              </button>
            </div>
          </div>
        </form>
      </section>

      <section className="mt-8 flex flex-col gap-4 border-t border-[#e4e3dc] pt-7 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-extrabold text-[#142941]">Le rôle de TR1 PHARMA</p>
          <p className="mt-2 text-xs leading-6 text-[#77848a]">TR1 PHARMA est votre interlocuteur commercial et votre partenaire terrain. La marque concernée confirme les conditions définitives, la disponibilité, la facturation et la livraison des produits. Une demande de présentation ou d’étude d’implantation n’est pas une commande.</p>
        </div>
        <span className="shrink-0 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#a66a43]">TR1 PHARMA · Officine & terrain</span>
      </section>
    </div>
  </main>;
}
