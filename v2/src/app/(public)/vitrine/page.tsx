import {BrandBadges} from "@/components/catalogue/brand-benefits";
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
import {ImplantationRequestForm} from "./implantation-request-form";
import {BrandMultiSelect} from "./brand-multi-select";
import {implantationLabel} from "./implantation-link";
import {implantationObjectives} from "./implantation-objectives";
import {PublicShareSource} from "./public-share-source";
import {publicCatalogueUrl,shareCodePattern} from "@/lib/public-catalogue-links";
import {BrandHero} from "./brand-visuals";
import {ProductImage} from "./product-image";
import {VogBrandCard} from "./vog-protect/vog-brand-card";
import type {ShopProduct} from "./shop-header";
import {sanitizePublicProduct} from "@/lib/public-catalogue";
import {catalogueUniverses,catalogueUniverseFor,profiles} from "./catalogue-universes";
import {ShopProductGrid} from "./produits/products-grid";
import {storefrontFeatured,storefrontName} from "./storefront-products";
import styles from "./catalogue-design.module.css";

export const metadata:Metadata={
  title:"Catalogue marques & implantations officinales | TR1 PHARMA",
  alternates:{canonical:publicCatalogueUrl},
  description:"Explorez une sélection de marques à développer en pharmacie. TR1 PHARMA vous accompagne dans vos projets de référencement et d'implantation.",
};

type Brand={id:string;name:string;slug:string;description:string|null};
type RawShopProduct=ShopProduct&{retail_ttc?:number|string|null};

// Sélection éditoriale, pas un classement des ventes. La liste tourne chaque lundi.
const spotlightEditorial:Record<string,{description:string;selection:string}>={
  "beauty-of-joseon":{
    description:"Découvrez une gamme de soins coréens qui associe des ingrédients traditionnels comme le riz et le ginseng à des routines simples à conseiller.",
    selection:"K-beauty · Soins du visage",
  },
  "mel-uniq":{
    description:"Une routine visage pensée pour les peaux riches en mélanine, du nettoyage aux soins ciblés pour l’éclat et l’uniformité du teint.",
    selection:"Soins du visage · Éclat",
  },
  mayilor:{
    description:"Des soins capillaires solides et rechargeables pour les cheveux texturés, du shampoing à la crème coiffante.",
    selection:"Soins capillaires · Cheveux texturés",
  },
};


function editorialWeek(date:Date){
  const parts=new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Paris",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(date);
  const number=(type:"year"|"month"|"day")=>Number(parts.find(part=>part.type===type)?.value);
  return Math.floor((Date.UTC(number("year"),number("month")-1,number("day"))-Date.UTC(2026,11,7))/604800000);
}

function BrandIcon({kind}:{kind:"beauty"|"nutrition"|"wellness"|"supplies"}){
  if(kind==="beauty")return <Sparkles size={18} strokeWidth={1.8}/>;
  if(kind==="wellness")return <Leaf size={18} strokeWidth={1.8}/>;
  return <PackageCheck size={18} strokeWidth={1.8}/>;
}

export default async function Vitrine({
  searchParams,
}:{
  searchParams:Promise<{marque?:string;marques?:string;envoye?:string;erreur?:string;univers?:string;references?:string;lien?:string;objectif?:string;vedette?:string}>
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
  const objective=implantationObjectives.find(item=>item.id===params.objectif);
  const rawSlugList=params.marques??params.marque;
  const requestedSlugs=typeof rawSlugList==="string"?rawSlugList.slice(0,2000).split(",").slice(0,20).map(slug=>slug.trim()).filter(Boolean):[];
  const filteredBrands=brands.filter(b=>!params.univers||catalogueUniverseFor(b.slug)===params.univers);
  const showVog=!params.univers||params.univers==="supplies";
  const brandCount=filteredBrands.length+Number(showVog);
  const productsByBrand=new Map<string,ShopProduct[]>();
  for(const product of products){
    const range=productsByBrand.get(product.brand_slug);
    if(range)range.push(product);
    else productsByBrand.set(product.brand_slug,[product]);
  }
  const brandNames=Object.fromEntries(brands.map(brand=>[brand.slug,brand.name]));
  const initialShareCode=typeof params.lien==="string"&&shareCodePattern.test(params.lien)?params.lien:"";
  const spotlightBrands=Object.keys(spotlightEditorial).flatMap(slug=>{
    const brand=brands.find(b=>b.slug===slug);
    return brand&&(productsByBrand.get(slug)?.length??0)>0?[brand]:[];
  });
  const featuredIndex=spotlightBrands.length?(editorialWeek(new Date())%spotlightBrands.length+spotlightBrands.length)%spotlightBrands.length:0;
  const weeklyBrand=spotlightBrands.find(b=>b.slug===process.env.TR1_CATALOGUE_FEATURED_BRAND?.trim())??spotlightBrands[featuredIndex];
  const spotlightBrand=spotlightBrands.find(b=>b.slug===params.vedette)??weeklyBrand;
  const shelfAll=storefrontFeatured(products).filter(product=>product.image_url);
  const shelfSpotlight=spotlightBrand?shelfAll.filter(product=>product.brand_slug===spotlightBrand.slug).slice(0,4):[];
  const featuredIds=new Set(shelfSpotlight.map(product=>product.id));
  const shelf=[...shelfSpotlight,...shelfAll.filter(product=>!featuredIds.has(product.id))].slice(0,8);
  const spotlight=spotlightBrand?spotlightEditorial[spotlightBrand.slug]:null;
  const spotlightHref=spotlightBrand?"/vitrine/brands/"+spotlightBrand.slug+(initialShareCode?"?lien="+encodeURIComponent(initialShareCode):""):null;
  function spotlightChoiceHref(slug:string){
    const query=new URLSearchParams();
    for(const key of ["marque","marques","references","objectif","envoye","erreur"] as const){
      const value=params[key];
      if(typeof value==="string"&&value)query.set(key,value);
    }
    if(initialShareCode)query.set("lien",initialShareCode);
    query.set("vedette",slug);
    return "/vitrine?"+query.toString();
  }
  const requestedReferences=typeof params.references==="string"?params.references.slice(0,800).split(",").slice(0,20):[];
  const validReferences=[...new Set(requestedReferences)].filter(id=>products.some(product=>product.id===id));
  const initialSlugs=[...new Set([...requestedSlugs,...products.filter(product=>validReferences.includes(product.id)).map(product=>product.brand_slug)])].filter(slug=>brands.some(b=>b.slug===slug));
  const referenceOptions=products.map(product=>({id:product.id,name:storefrontName(product.name,product.ean,product.format),brand:product.brand_slug,format:product.format,ean:product.ean}));

  const universeLinks=[{value:"",label:"Toutes les marques",kind:undefined},...catalogueUniverses];
  const requestOfficineAccess=<Link
    href={new URL("/catalogue/demander-acces",publicCatalogueUrl).href}
    className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-lg border border-white/45 px-3 text-xs font-semibold text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:px-4 sm:text-sm"
  >
    Demander un accès officine <ArrowRight size={15} aria-hidden="true"/>
  </Link>;
  return <main id="contenu" className={styles.page}>
    <div className={styles.shell}>
      {!params.univers&&<>
        {spotlightBrand&&spotlight&&spotlightHref?<section className={styles.shopHero} aria-labelledby="tr1-catalogue-title">
          <div className={styles.shopHeroCopy}>
            <div key={spotlightBrand.slug} className={styles.spotlightCopy}>
            <p className={styles.heroKicker}>{spotlightBrand.slug===weeklyBrand?.slug?"À la une cette semaine":"La marque à découvrir"}</p>
            <h1 id="tr1-catalogue-title" className={styles.shopHeroTitle}>{spotlightBrand.name}</h1>
            <p className="mt-2 text-xs font-semibold tracking-wide text-[var(--catalogue-on-ink-accent)]">{spotlight.selection}</p>
            <p className={styles.shopHeroDescription}>{spotlight.description}</p>
            <div className={styles.shopHeroActions}>
              <Link href="/vitrine/officines" className={styles.primary}>Marques, conditions et commande <ArrowRight size={16} aria-hidden="true"/></Link>
              <Link href={spotlightHref} className={styles.secondary}>Découvrir la gamme</Link>
            </div>
            {requestOfficineAccess}
            <p className="mt-2 text-xs leading-5 text-[var(--catalogue-on-ink)]">Catalogue consultable sans compte</p>
            </div>
            {spotlightBrands.length>1&&<nav aria-label="Marques à découvrir" className={styles.spotlightChoices}>
              {spotlightBrands.map(brand=><Link key={brand.slug} scroll={false} href={spotlightChoiceHref(brand.slug)} aria-current={brand.slug===spotlightBrand.slug?"true":undefined} className={styles.spotlightChoice}>{brand.name}</Link>)}
            </nav>}
          </div>
          <div key={spotlightBrand.slug} className={styles.spotlightMedia+" relative min-h-[155px] overflow-hidden bg-[var(--catalogue-media)] sm:min-h-[250px] md:min-h-full"}>
            <BrandHero slug={spotlightBrand.slug} name={spotlightBrand.name} priority/>
          </div>
        </section>:
        <section className={styles.shopHero} aria-labelledby="tr1-catalogue-title">
          <div className={styles.shopHeroCopy}>
            <p className={styles.heroKicker}>TR1 PHARMA · Catalogue officinal</p>
            <h1 id="tr1-catalogue-title" className={styles.shopHeroTitle}>Les gammes qui ont leur place <em>dans votre officine.</em></h1>
            <p className={styles.shopHeroDescription}>Repérez les références qui répondent aux besoins de votre clientèle. Une fois la gamme en rayon, on reste à vos côtés pour former votre équipe et suivre les ventes.</p>
            <div className={styles.shopHeroActions}>
              <Link href="/vitrine/produits" className={styles.primary}>Voir tous les produits <ArrowRight size={16} aria-hidden="true"/></Link>
              <a href="/vitrine/officines" className={styles.secondary}>Marques et conditions</a>
            </div>
            {requestOfficineAccess}
            <p className="mt-2 text-xs leading-5 text-[var(--catalogue-on-ink)]">Catalogue consultable sans compte</p>
            <a href="#accompagnement" className={styles.shopHeroService}><BadgeCheck size={16} aria-hidden="true"/> Du sell-in au sell-out, un partenaire qui reste.</a>
          </div>
        </section>
        }
        <nav className={styles.shopUniverses} aria-label="Explorer les produits par univers">
          {catalogueUniverses.map(universe=><Link className={styles.shopUniverse+" "+styles.livelyControl} key={universe.value} href={"/vitrine/produits?univers="+universe.value}>
            <span className={styles.shopUniverseIcon} aria-hidden="true"><BrandIcon kind={universe.kind}/></span>
            <span><strong>{universe.label}</strong><small>{universe.hint}</small></span>
            <ArrowRight className={styles.shopUniverseArrow} size={16} aria-hidden="true"/>
          </Link>)}
        </nav>
        {spotlight&&<section aria-labelledby="tr1-catalogue-guide" className="mb-6 flex flex-wrap items-center justify-between gap-x-5 gap-y-2 border-b border-[var(--catalogue-line)] pb-4 sm:mb-8">
          <div className="max-w-3xl">
            <h2 id="tr1-catalogue-guide" className="text-sm font-bold text-[var(--catalogue-ink)]">Les gammes qui ont leur place dans votre officine.</h2>
            <p className="mt-1 text-xs leading-5 text-[var(--catalogue-muted)] sm:text-sm">Repérez les références qui répondent aux besoins de votre clientèle. Une fois la gamme en rayon, on reste à vos côtés pour former votre équipe et suivre les ventes.</p>
          </div>
          <a href="#marques" className="inline-flex min-h-11 items-center gap-2 text-xs font-bold text-[var(--catalogue-ink)] sm:text-sm">Explorer les marques <ArrowRight size={15} aria-hidden="true"/></a>
        </section>}
        {shelf.length>0&&<section id="produits" className={styles.sectionAnchor+" "+styles.livelyShelf+" mb-12 sm:mb-16"} aria-labelledby="tr1-shelf-title">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2 sm:mb-5">
            <div><p className={styles.brandTag}>À découvrir en rayon</p><h2 id="tr1-shelf-title" className={styles.sectionTitle+" mt-1"}>La sélection TR1</h2></div>
            <Link href="/vitrine/produits" className="inline-flex min-h-11 items-center gap-1 text-xs font-bold text-[var(--catalogue-ink)] sm:text-sm">Tous les produits <ArrowRight size={15} aria-hidden="true"/></Link>
          </div>
          <ShopProductGrid products={shelf} brandNames={brandNames}/>
        </section>}
      </>}
      <section id="marques" className={styles.sectionAnchor+" pt-5 sm:pt-8"} aria-labelledby="tr1-marques-title">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="mb-2 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[var(--catalogue-accent-text)]">Catalogue multimarque</p>
            {params.univers?<h1 id="tr1-marques-title" className={styles.sectionTitle}>{universeLinks.find(u=>u.value===params.univers)?.label??"Les marques"}</h1>:<h2 id="tr1-marques-title" className={styles.sectionTitle}>Les marques</h2>}
          </div>
          <span className="text-xs font-semibold text-[var(--catalogue-muted)]">{brandCount} {brandCount===1?"marque":"marques"}</span>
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
            return <Link key={brand.id} href={"/vitrine/brands/"+brand.slug} aria-label={"Voir la gamme "+brand.name} aria-describedby={preview.length?"apercu-"+brand.slug:undefined} className={"group "+styles.brandCard+" "+styles.livelyCard}>
              <div className={styles.brandPicture+" bg-gradient-to-br "+profile.tone}><BrandHero slug={brand.slug} name={brand.name}/></div>
              <div className={styles.brandCardCopy}>
                <p className={styles.brandTag}>{profile.segment.split(" · ")[0]}</p>
                <h3 className={styles.brandName}>{brand.name}</h3>
                <p className={styles.brandDescription}>{profile.focus}</p>
                <BrandBadges slug={brand.slug}/>
                {preview.length>0&&<div id={"apercu-"+brand.slug} className="mt-3 mb-2 border-t border-[var(--catalogue-line)] pt-2">
                  <p className="mb-1.5 text-[10px] font-semibold text-[var(--catalogue-muted)]">Dans cette gamme</p>
                  <ul className="grid gap-1">
                    {preview.map(product=><li key={product.id} className="flex min-w-0 items-center gap-1.5">
                      <span aria-hidden="true" className="block h-8 w-8 shrink-0 overflow-hidden rounded-md bg-[var(--catalogue-media)]"><ProductImage src={product.image_url} name={product.name} compact className="h-full w-full object-contain p-0.5"/></span>
                      <span className="line-clamp-2 min-w-0 break-words text-[11px] leading-tight text-[var(--catalogue-muted)]">{storefrontName(product.name,product.ean,product.format)}</span>
                    </li>)}
                  </ul>
                </div>}
                <span className={styles.brandMeta}><span>{count} {count===1?"référence":"références"}</span><span className="flex items-center gap-1 text-[10px] sm:gap-2 sm:text-xs"><span>Voir la gamme</span><ArrowRight size={13} className="shrink-0" aria-hidden="true"/></span></span>
              </div>
            </Link>;
          })}
          {showVog&&<VogBrandCard/>}
        </div>
        {!brandCount&&<p className="rounded-xl border bg-white p-5 text-sm">Aucune marque dans cet univers. Choisissez un autre filtre.</p>}
      </section>
      <section id="accompagnement" className={styles.sectionAnchor+" mt-10 mb-8 grid items-center gap-4 rounded-2xl border border-[var(--catalogue-line)] bg-[var(--catalogue-surface)] p-5 sm:grid-cols-[1fr_auto] sm:p-8"} aria-labelledby="tr1-service">
        <div>
          <p className={styles.brandTag}>Accompagnement officinal</p>
          <h2 id="tr1-service" className={styles.panelTitle+" mt-2 text-2xl text-[var(--catalogue-ink)] sm:text-3xl"}>Du sell-in au sell-out, un partenaire qui reste.</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--catalogue-muted)]">TR1 vous aide à choisir vos gammes et à les développer après l’implantation : formation d’équipe, mise en rayon et suivi des ventes.</p>
        </div>
        <a href="#contact" className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-[var(--catalogue-ink)]">{implantationLabel} <ArrowRight size={16} aria-hidden="true"/></a>
      </section>

      <section aria-labelledby="partner-vitrine" className="mb-8 grid items-center gap-5 rounded-[26px] bg-[var(--catalogue-ink)] p-6 text-white sm:grid-cols-[1fr_auto] sm:p-9">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--catalogue-on-ink-accent)]">TR1 Partner · Programme pilote</p>
          <h2 id="partner-vitrine" className={styles.panelTitle+" mt-2 text-3xl"}>L’implantation n’est que le début.</h2>
          <p className="mt-3 max-w-xl text-sm leading-6 text-[var(--catalogue-on-ink)]">Un point sur les premières ventes, une formation chaque trimestre et des avantages réservés aux gammes réellement travaillées, selon le plan convenu.</p>
        </div>
        <Link href="/partenaires" className={styles.primary+" min-h-12 justify-self-start"}>Découvrir TR1 Partner <ArrowRight size={17} aria-hidden="true" /></Link>
      </section>

      <section id="contact" aria-labelledby="tr1-implantation" className={styles.sectionAnchor+" overflow-hidden rounded-[24px] border border-[var(--catalogue-line)] bg-white shadow-sm"}>
        {params.envoye==="1"?<>
          <PublicShareSource initialCode={initialShareCode} completed/>
          <div className="max-w-2xl px-5 py-7 sm:px-9 sm:py-10" role="status">
            <BadgeCheck size={30} className="mb-3 text-[var(--catalogue-success)]" aria-hidden="true"/>
            <h2 id="tr1-implantation" className="text-2xl font-bold text-[var(--catalogue-ink)] sm:text-3xl">Demande d’implantation reçue</h2>
            <p className="mt-3 text-sm leading-6 text-[var(--catalogue-muted)]">TR1 va étudier votre demande et vous envoyer par e-mail un lien vers votre catalogue professionnel. Vous pourrez consulter vos conditions d’achat, retrouver les références demandées et choisir vos quantités.</p>
            <p className="mt-2 text-sm font-semibold text-[var(--catalogue-muted)]">Aucune commande n’a été passée.</p>
            <Link href="/vitrine/produits" className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-bold text-[var(--catalogue-ink)]">Continuer à explorer <ArrowRight size={16} aria-hidden="true"/></Link>
          </div>
        </>:<>
          <div className="bg-[var(--tr1-navy)] px-4 py-4 text-white sm:px-8 sm:py-6">
            <h2 id="tr1-implantation" className="text-xl font-bold tracking-tight sm:text-3xl">Vos conditions d’implantation</h2>
            <p className="mt-1 text-sm leading-5 text-[var(--catalogue-on-ink)]">Recevez votre lien pro par e-mail, sans engagement.</p>
          </div>

          <ImplantationRequestForm className="px-4 py-4 sm:px-8 sm:py-6">
            <PublicShareSource initialCode={initialShareCode} completed={false}/>
            {params.erreur&&<p role="alert" className="mb-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">La demande n’a pas pu être enregistrée. Vérifiez vos coordonnées et les marques choisies.</p>}

            <BrandMultiSelect key={initialSlugs.join(",")+":"+validReferences.join(",")} brands={brands} initialSlugs={initialSlugs} products={referenceOptions} initialProductIds={validReferences}>
              <fieldset className="mt-3">
                <legend className="mb-2 text-sm font-bold text-[var(--catalogue-ink)]">Vos coordonnées professionnelles</legend>
                <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                  {[
                    ["pharmacy_name","Nom de la pharmacie","organization","Ex. : Pharmacie du Centre"],
                    ["city","Ville","address-level2","Ex. : Aix-en-Provence"],
                    ["contact_name","Votre nom","name","Prénom et nom"],
                    ["email","E-mail professionnel","email","nom@pharmacie.fr"],
                  ].map(([name,label,auto,placeholder])=><label key={name} className={"grid min-w-0 gap-1 text-xs font-bold text-[var(--catalogue-muted)] "+(name==="pharmacy_name"||name==="email"?"col-span-2 sm:col-span-1":"")}>
                    {label}
                    <input id={"implantation-"+name} name={name} type={name==="email"?"email":"text"} autoComplete={auto} minLength={2} maxLength={name==="email"?254:name==="contact_name"||name==="city"?120:180} required placeholder={placeholder} className="min-h-11 w-full min-w-0 rounded-lg border border-[var(--catalogue-control)] bg-[var(--catalogue-white)] px-3 text-base font-medium text-[var(--catalogue-ink)] placeholder:text-[var(--catalogue-muted)] sm:text-sm"/>
                  </label>)}
                </div>
              </fieldset>
            </BrandMultiSelect>
            <details key={objective?.id??"libre"} open={objective?true:undefined} className="mt-2 rounded-lg border border-[var(--catalogue-line)] px-3">
              <summary className="min-h-10 cursor-pointer py-2.5 text-sm font-semibold text-[var(--catalogue-ink)]">Préciser votre projet (facultatif)</summary>
              <label className="mb-3 grid gap-1 text-xs font-bold text-[var(--catalogue-muted)]">
                Votre projet
                <textarea name="note" defaultValue={objective?.note} rows={3} maxLength={40000} placeholder="Ex. : première implantation, extension du rayon…" className="rounded-lg border border-[var(--catalogue-control)] bg-[var(--catalogue-white)] px-3 py-2 text-base font-medium text-[var(--catalogue-ink)] sm:text-sm"/>
              </label>
            </details>
            <div aria-hidden="true" className="absolute -left-[10000px]"><input name="website" tabIndex={-1} autoComplete="off"/></div>
            <div className="mt-3">
              <button type="submit" className={styles.primary+" min-h-12 w-full px-5 py-2.5 disabled:opacity-60 sm:w-auto"}>
                {implantationLabel} <ArrowRight size={16} aria-hidden="true"/>
              </button>
              <p className="mt-2 text-[11px] leading-5 text-[var(--catalogue-muted)]">Aucun engagement de commande. Si vous avez utilisé un lien de présentation, la demande peut y être rattachée. <Link href="/politique-de-confidentialite" className="font-semibold underline underline-offset-2">Confidentialité</Link>.</p>
            </div>
          </ImplantationRequestForm>
        </>}
      </section>

      <section className="mt-8 flex flex-col gap-4 border-t border-[var(--catalogue-line)] pt-7 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-extrabold text-[var(--catalogue-ink)]">Le rôle de TR1 PHARMA</p>
          <p className="mt-2 text-xs leading-6 text-[var(--catalogue-muted)]">TR1 PHARMA est votre interlocuteur commercial et votre partenaire terrain. La marque concernée confirme les conditions définitives, la disponibilité, la facturation et la livraison des produits. Une demande de présentation ou d’étude d’implantation n’est pas une commande.</p>
        </div>
        <span className="shrink-0 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[var(--catalogue-accent-text)]">TR1 PHARMA · Officine & terrain</span>
      </section>
    </div>
  </main>;
}
