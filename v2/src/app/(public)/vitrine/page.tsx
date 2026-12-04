import type {Metadata} from "next";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Compass,
  Headset,
  Layers3,
  Leaf,
  PackageCheck,
  Sparkles,
  Store,
  Target,
} from "lucide-react";
import {createServerSupabase} from "@/lib/supabase/server";
import {submitBrandInterest} from "./actions";
import {BrandMultiSelect} from "./brand-multi-select";
import {SelectionNote} from "./selection-draft";
import {PublicShareSource} from "./public-share-source";
import {publicCatalogueUrl,shareCodePattern} from "@/lib/public-catalogue-links";
import {BrandHero} from "./brand-visuals";
import {ProductImage} from "./product-image";
import type {ShopProduct} from "./shop-header";
import {sanitizePublicProduct,formatRecommendedRetailPrice} from "@/lib/public-catalogue";
import styles from "./catalogue-design.module.css";

export const metadata:Metadata={
  title:"Catalogue marques & implantations officinales | TR1 PHARMA",
  alternates:{canonical:publicCatalogueUrl},
  description:"Explorez une sélection de marques à développer en pharmacie. TR1 PHARMA vous accompagne dans vos projets de référencement et d'implantation.",
};

type Brand={id:string;name:string;slug:string;description:string|null};
type RawShopProduct=ShopProduct&{retail_ttc?:number|string|null};

const profiles:Record<string,{segment:string;focus:string;letter:string;tone:string;kind:"beauty"|"nutrition"|"wellness"}>={
  "mel-uniq":{segment:"Dermocosmétique · Soins du visage",focus:"Rituel visage pour les peaux riches en mélanine",letter:"MU",tone:"from-[#f2dce2] via-[#f5e8e7] to-[#f8f2ed]",kind:"wellness"},
  mayilor:{segment:"Capillaire · Cheveux texturés",focus:"Soins solides en sticks rechargeables",letter:"MY",tone:"from-[#ecdbc6] via-[#f6e8d9] to-[#fbf6ef]",kind:"wellness"},
  "beauty-of-joseon":{
    segment:"K-beauty · Soins du visage",
    focus:"Soins coréens et routines visage",
    letter:"B",
    tone:"from-[#ead8cf] via-[#f4e9e2] to-[#f7f3ed]",
    kind:"beauty",
  },
  biodance:{
    segment:"K-beauty · Masques & soins",
    focus:"Soins coréens et masques pour le visage",
    letter:"BIO",
    tone:"from-[#d9e5e5] via-[#e9f0ee] to-[#f7f5f0]",
    kind:"beauty",
  },
  "dr-althea":{
    segment:"K-beauty · Dermocosmétique",
    focus:"Soins dermocosmétiques coréens",
    letter:"A",
    tone:"from-[#e6dce9] via-[#f0e9f0] to-[#f8f4f5]",
    kind:"beauty",
  },
  medicube:{
    segment:"K-beauty · Skin care",
    focus:"Soins de la peau et dermocosmétique",
    letter:"M",
    tone:"from-[#d7e0e8] via-[#e9eef1] to-[#f7f6f2]",
    kind:"beauty",
  },
  cosrx:{
    segment:"K-beauty · Soins du visage",
    focus:"Soins coréens du visage : nettoyage, hydratation et soins ciblés",
    letter:"C",
    tone:"from-[#efe7d6] via-[#f7f2e8] to-[#faf8f3]",
    kind:"beauty",
  },
  bloomster:{
    segment:"Micronutrition · Champignons",
    focus:"Compléments autour des champignons et de la micronutrition",
    letter:"BL",
    tone:"from-[#dce5d9] via-[#edf1e9] to-[#f8f5ed]",
    kind:"nutrition",
  },
  vitalora:{
    segment:"Micronutrition · Compléments",
    focus:"Micronutrition et compléments alimentaires",
    letter:"V",
    tone:"from-[#e3e5d3] via-[#f0f0e6] to-[#f8f5ed]",
    kind:"nutrition",
  },
  noto:{
    segment:"Bien-être · Capillaire",
    focus:"Gammes de bien-être et capillaires",
    letter:"N",
    tone:"from-[#d8e1da] via-[#e9efeb] to-[#f6f4ed]",
    kind:"wellness",
  },
  "vk-swiss":{
    segment:"Compléments alimentaires",
    focus:"Compléments à base de plantes et de ghee suisse",
    letter:"VK",
    tone:"from-[#e7dfcc] via-[#f1ebdd] to-[#f8f5ee]",
    kind:"nutrition",
  },
};

function BrandIcon({kind}:{kind:"beauty"|"nutrition"|"wellness"}){
  if(kind==="beauty")return <Sparkles size={18} strokeWidth={1.8}/>;
  if(kind==="wellness")return <Leaf size={18} strokeWidth={1.8}/>;
  return <PackageCheck size={18} strokeWidth={1.8}/>;
}

export default async function Vitrine({
  searchParams,
}:{
  searchParams:Promise<{marque?:string;marques?:string;envoye?:string;erreur?:string;projet?:string;univers?:string;selection?:string;lien?:string}>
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
  const requestedSlugs=(params.marques??params.marque??"").split(",").map(slug=>slug.trim()).filter(Boolean);
  const filteredBrands=brands.filter(b=>!params.univers||(profiles[b.slug]?.kind??"wellness")===params.univers);
  const productsByBrand=new Map<string,ShopProduct[]>();
  for(const product of products){
    const range=productsByBrand.get(product.brand_slug);
    if(range)range.push(product);
    else productsByBrand.set(product.brand_slug,[product]);
  }
  const featured=filteredBrands.map(b=>{const list=(productsByBrand.get(b.slug)??[]).filter(p=>p.requestable!==false&&p.image_url);return list.find(p=>b.slug==="beauty-of-joseon"&&p.ean==="8809782555508")??list[0]}).filter((p):p is ShopProduct=>Boolean(p)).slice(0,4);
  const initialShareCode=typeof params.lien==="string"&&shareCodePattern.test(params.lien)?params.lien:"";
  const initialSlugs=[...new Set(requestedSlugs)].filter(slug=>brands.some(b=>b.slug===slug));

  const universeLinks=[
    {value:"",label:"Toutes les marques"},
    {value:"beauty",label:"K-beauty",kind:"beauty" as const},
    {value:"nutrition",label:"Micronutrition",kind:"nutrition" as const},
    {value:"wellness",label:"Beauté & bien-être",kind:"wellness" as const},
  ];
  return <main id="contenu" className={styles.page}>
    <div className={styles.shell}>
      {!params.univers&&<><section className={styles.hero} aria-labelledby="tr1-catalogue-title">
        <div className={styles.heroCopy}>
          <p className={styles.heroKicker}>TR1 PHARMA · Sélection officinale</p>
          <h1 id="tr1-catalogue-title" className={styles.heroTitle}>Du sell-in au sell-out, <em>un partenaire qui reste.</em></h1>
          <p className={styles.heroDescription}>TR1 PHARMA vous aide à choisir et à implanter les marques adaptées à votre officine. Après la première commande, on revient : pour former votre équipe, travailler la mise en rayon et regarder avec vous ce qui se vend, ce qu’il faut ajuster et ce qui mérite d’être réassorti.</p>
          <div className={styles.heroActions}>
            <a href="#marques" className={styles.primary}>Découvrir les marques <ArrowRight size={16} aria-hidden="true"/></a>
            <a href="#contact" className={styles.secondary}>Préparer mon implantation</a>
          </div>
        </div>
        <div className={styles.heroVisual}>
          <BrandHero slug="beauty-of-joseon" name="Beauty of Joseon" priority/>
          <Link className={styles.imageLabel} href="/vitrine/brands/beauty-of-joseon">Beauty of Joseon <ArrowRight size={15} aria-hidden="true"/></Link>
        </div>
      </section>
      <nav aria-label="Parcours officine" className="my-4 grid grid-cols-3 gap-1 overflow-hidden rounded-xl border border-[#dce0d4] bg-[#fffdf8] p-1 sm:my-6 sm:gap-3 sm:p-2">
        {[
          {n:"01",title:"Découvrir",detail:"Sans compte",href:"#marques"},
          {n:"02",title:"Sélectionner",detail:"Produits et quantités",href:"/vitrine/produits"},
          {n:"03",title:"Obtenir mes tarifs",detail:"Lien privé officine",href:"#contact"},
        ].map(x=><Link key={x.n} href={x.href} className="min-w-0 rounded-lg px-2 py-2.5 hover:bg-[#edf0e7] sm:flex sm:items-center sm:gap-3 sm:px-4"><span className="block text-[10px] font-bold text-[#7b523c] sm:text-xs">{x.n}</span><span className="block min-w-0"><span className="block text-xs font-extrabold leading-tight text-[#233d34] sm:text-sm">{x.title}</span><span className="mt-1 hidden text-xs text-[#52675a] sm:block">{x.detail}</span></span></Link>)}
      </nav></>}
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
      {!!featured.length&&!params.univers&&<section className="mt-12 pb-7"><div className="mb-4 flex items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-widest text-[#8a6651]">Découvrir les gammes</p><h2 className={styles.sectionTitle}>Quelques produits à découvrir</h2></div><Link href="/vitrine/produits" className="text-xs font-semibold underline underline-offset-4 sm:text-sm">Tous les produits</Link></div><div className="grid grid-cols-2 gap-3 lg:grid-cols-4 sm:gap-5">{featured.map(p=><Link key={p.id} href={"/vitrine/brands/"+p.brand_slug+"/produits/"+encodeURIComponent(p.id)} className="group flex flex-col rounded-2xl border border-[#e4e3dc] bg-white p-3 transition hover:shadow-md"><div className="aspect-square overflow-hidden rounded-xl bg-[#f5f3ef]"><ProductImage src={p.image_url} name={p.name} format={p.format} className="h-full w-full object-contain p-4 transition group-hover:scale-105"/></div><p className="mt-3 text-[10px] font-semibold uppercase tracking-wide text-[#8a6651]">{brands.find(b=>b.slug===p.brand_slug)?.name}</p><p className="mt-1 text-sm font-semibold">{p.name}</p><p className="mt-1 text-xs text-[#64747c]">{p.format}</p>{p.recommended_retail_ttc!=null&&<p className="mt-2 text-sm font-bold text-[#253e37]"><span className="block text-[10px] font-medium uppercase tracking-wide text-[#64747c]">Prix de vente conseillé</span>{formatRecommendedRetailPrice(p.recommended_retail_ttc)} TTC</p>}<div className="mt-auto pt-3"><span className="text-xs font-semibold text-[#526a60]">Découvrir la référence</span></div></Link>)}</div></section>}
      <section className="grid gap-4 py-9 sm:grid-cols-3 sm:gap-0 sm:divide-x sm:divide-[#e5e1d9]">
        <div className="flex items-center gap-4 px-2 sm:px-7">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#e9efed] text-[#31576a]"><Store size={19}/></span>
          <div><p className="text-sm font-extrabold">{brands.length} marques à découvrir</p><p className="mt-1 text-xs text-[#77838a]">Une offre multimarque à explorer</p></div>
        </div>
        <div className="flex items-center gap-4 px-2 sm:px-7">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#f2e8df] text-[#a46b45]"><Target size={19}/></span>
          <div><p className="text-sm font-extrabold">Un projet à votre mesure</p><p className="mt-1 text-xs text-[#77838a]">Assortiment et référencement étudiés</p></div>
        </div>
        <div className="flex items-center gap-4 px-2 sm:px-7">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#e9e9dc] text-[#69724e]"><Headset size={19}/></span>
          <div><p className="text-sm font-extrabold">Un interlocuteur terrain</p><p className="mt-1 text-xs text-[#77838a]">TR1 coordonne votre demande</p></div>
        </div>
      </section>

      <section className="relative mb-8 overflow-hidden rounded-[28px] bg-[#e9eee9] px-6 py-9 sm:px-10 sm:py-12">
        <div aria-hidden="true" className="absolute -right-12 -top-24 h-72 w-72 rounded-full border border-[#31576a]/10"/>
        <div className="relative grid gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#a66a43]">Votre projet officinal</p>
            <h2 className="mt-3 max-w-md text-3xl font-semibold leading-tight tracking-[-0.035em] text-[#142941] sm:text-[38px]">Une implantation réussie commence par <span className="font-serif italic font-normal text-[#a66a43]">le bon échange.</span></h2>
            <p className="mt-4 max-w-md text-sm leading-7 text-[#64747c]">Vous avez repéré une marque ? Vous souhaitez élargir votre offre ou étudier un nouvel univers ? TR1 vous accompagne pour construire une proposition cohérente avec votre officine.</p>
            <a href="#contact" className="mt-7 inline-flex items-center gap-2 rounded-full bg-[#142941] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#25465d]">Parler de mon projet <ArrowRight size={16}/></a>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              {n:"01",icon:<Compass size={20}/>,title:"Explorer",text:"Identifier les univers et les marques qui vous intéressent."},
              {n:"02",icon:<Layers3 size={20}/>,title:"Étudier",text:"Construire un assortiment et demander les conditions applicables."},
              {n:"03",icon:<Headset size={20}/>,title:"Accompagner",text:"Suivre votre projet avec un interlocuteur terrain."},
            ].map(step=><article key={step.n} className="rounded-2xl border border-white/80 bg-white/75 p-5 backdrop-blur-sm">
              <div className="flex items-center justify-between text-[#31576a]"><span>{step.icon}</span><span className="font-serif text-sm italic text-[#b17a52]">{step.n}</span></div>
              <h3 className="mt-7 text-lg font-extrabold text-[#142941]">{step.title}</h3>
              <p className="mt-2 text-xs leading-5 text-[#748188]">{step.text}</p>
            </article>)}
          </div>
        </div>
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
              <h2 className="mt-3 text-3xl font-semibold tracking-[-0.035em] sm:text-4xl">Demandez les conditions pour votre officine.</h2>
              <p className="mt-3 max-w-xl text-sm leading-7 text-white/75">Indiquez les marques qui vous intéressent. TR1 vérifie votre demande avant de vous communiquer les conditions et le lien pro de votre officine.</p>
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
          <p className="mt-3 text-sm leading-6 text-[#536b79]">Consultez les catalogues produits librement, sans remplir ce formulaire. Les liens ci-dessous s’ouvrent dans un nouvel onglet pour conserver votre sélection.</p>
          <BrandMultiSelect brands={brands} initialSlugs={initialSlugs}/>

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
                <SelectionNote initialNote={(params.projet??"").slice(0,40000)} fromSelection={params.selection==="1"}/>
              </label>
            </div>
            <div aria-hidden="true" className="absolute -left-[10000px]"><input name="website" tabIndex={-1} autoComplete="off"/></div>
            <div className="mt-7 flex flex-wrap items-center justify-between gap-4">
              <p className="max-w-lg text-[11px] leading-5 text-[#7a8990]">Vos coordonnées sont utilisées pour traiter votre demande. Si vous êtes passé par un lien de présentation, la demande peut être rattachée à ce lien. Aucun engagement de commande n’est créé. <Link href="/politique-de-confidentialite" className="font-semibold underline underline-offset-2">Confidentialité</Link>.</p>
              <button className="inline-flex min-h-12 items-center justify-center gap-3 rounded-full bg-[#e9bd94] px-7 py-3 text-sm font-extrabold text-[#142941] shadow-sm transition hover:-translate-y-0.5 hover:bg-[#f1cda9]">
                Demander mes conditions <ArrowRight size={17}/>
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
