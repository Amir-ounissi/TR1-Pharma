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
import {BrandHero,BrandLogo} from "./brand-visuals";
import {ProductImage} from "./product-image";
import type {ShopProduct} from "./shop-header";
import {sanitizePublicProduct,formatRecommendedRetailPrice} from "@/lib/public-catalogue";

export const metadata:Metadata={
  title:"Catalogue marques & implantations officinales | TR1 PHARMA",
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
  searchParams:Promise<{marque?:string;marques?:string;envoye?:string;erreur?:string;projet?:string;univers?:string;selection?:string}>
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
  const featured=filteredBrands.map(b=>{const list=products.filter(p=>p.brand_slug===b.slug&&p.requestable!==false&&p.image_url);return list.find(p=>b.slug==="beauty-of-joseon"&&p.ean==="8809782555508")??list[0]}).filter((p):p is ShopProduct=>Boolean(p)).slice(0,4);
  const initialSlugs=[...new Set(requestedSlugs)].filter(slug=>brands.some(b=>b.slug===slug));

  return <main id="contenu" className="overflow-hidden bg-[#fbfaf7] text-[#142941]">
    <div className="mx-auto max-w-[1360px] px-4 pb-16 pt-5 sm:px-7 lg:px-10 lg:pt-8">
      <section className="grid overflow-hidden rounded-[28px] bg-[#ebe4d7] md:grid-cols-[1fr_1.05fr]">
       <div className="flex flex-col justify-center px-6 py-8 sm:px-10 lg:px-14 lg:py-12">
         <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#78533f]">TR1 PHARMA · Développement officinal</p>
         <h1 className="mt-4 max-w-xl font-serif text-4xl leading-tight text-[#253e37] sm:text-5xl">Des marques qui ont leur place dans votre officine. Un partenaire pour les faire tourner.</h1>
         <p className="mt-4 max-w-md text-sm leading-7 text-[#44574d]">Choisissez les gammes adaptées à votre clientèle. Ensemble, définissons l’assortiment, les formations et les actions en rayon.</p>
         <div className="mt-6 flex flex-wrap gap-3">
           <a href="#marques" className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[#253e37] px-5 py-3 text-sm font-semibold text-white">Découvrir les marques <ArrowRight size={15} aria-hidden="true" /></a>
           <a href="#contact" className="inline-flex min-h-12 items-center rounded-full border border-[#8b9b8e] bg-white/65 px-5 py-3 text-sm font-semibold text-[#253e37]">Préparer mon implantation</a>
         </div>
       </div>
       <div className="relative min-h-[200px] overflow-hidden md:min-h-[330px]"><BrandHero slug="beauty-of-joseon" name="Beauty of Joseon"/><Link href="/vitrine/brands/beauty-of-joseon" className="absolute bottom-4 left-4 rounded-full bg-white/95 px-4 py-2 text-xs font-semibold shadow-sm">Découvrir Beauty of Joseon <ArrowRight size={14} className="inline"/></Link></div>
      </section>
      {!!featured.length&&!params.univers&&<section className="py-8"><div className="mb-4 flex items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-widest text-[#8a6651]">Découvrir les gammes</p><h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#253e37] sm:text-3xl">À découvrir dans le catalogue</h2></div><Link href="/vitrine/produits" className="text-xs font-semibold underline underline-offset-4 sm:text-sm">Tous les produits</Link></div><div className="grid grid-cols-2 gap-3 lg:grid-cols-4 sm:gap-5">{featured.map(p=><Link key={p.id} href={"/vitrine/brands/"+p.brand_slug+"/produits/"+encodeURIComponent(p.id)} className="group flex flex-col rounded-2xl border border-[#e4e3dc] bg-white p-3 transition hover:shadow-md"><div className="aspect-square overflow-hidden rounded-xl bg-[#f5f3ef]"><ProductImage src={p.image_url} name={p.name} format={p.format} className="h-full w-full object-contain p-4 transition group-hover:scale-105"/></div><p className="mt-3 text-[10px] font-semibold uppercase tracking-wide text-[#8a6651]">{brands.find(b=>b.slug===p.brand_slug)?.name}</p><p className="mt-1 text-sm font-semibold">{p.name}</p><p className="mt-1 text-xs text-[#64747c]">{p.format}</p>{p.recommended_retail_ttc!=null&&<p className="mt-2 text-sm font-bold text-[#253e37]"><span className="block text-[10px] font-medium uppercase tracking-wide text-[#64747c]">Prix de vente conseillé</span>{formatRecommendedRetailPrice(p.recommended_retail_ttc)} TTC</p>}<div className="mt-auto pt-3"><span className="text-xs font-semibold text-[#526a60]">Découvrir la référence</span></div></Link>)}</div></section>}
      <section id="marques" className="scroll-mt-28 space-y-7 py-7 sm:py-10">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div className="max-w-2xl">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-[#a66a43]">La sélection TR1 PHARMA</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-[-0.035em] text-[#142941] sm:text-4xl">{params.univers==="beauty"?"K-beauty":params.univers==="nutrition"?"Micronutrition":params.univers==="wellness"?"Bien-être":"Toutes nos marques"}</h2>
            <p className="mt-4 text-sm leading-7 text-[#687982]">Découvrez les marques présentées aux officines, de la skincare coréenne à la micronutrition. Sélectionnez celles qui correspondent à votre stratégie de développement.</p>
          </div>
          <span className="rounded-full border border-[#dcded8] bg-white px-4 py-2 text-xs font-bold text-[#536b79]">{filteredBrands.length} marques à découvrir</span>
        </div>

        <nav className="flex flex-wrap gap-2" aria-label="Filtrer les marques">{[["","Toutes"],["beauty","K-beauty"],["nutrition","Micronutrition"],["wellness","Bien-être"]].map(([value,label])=><Link key={value} href={"/vitrine"+(value?"?univers="+value:"")+"#marques"} className={"rounded-full border px-4 py-2 text-xs font-semibold "+((params.univers||"")===value?"bg-[#253e37] text-white":"bg-white text-[#253e37]")}>{label}</Link>)}</nav><div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
          {filteredBrands.map((brand)=>{
            const assortment=products.filter(p=>p.brand_slug===brand.slug&&p.requestable!==false);
            const profile=profiles[brand.slug]??{segment:"Sélection officinale",focus:"Marque présentée par TR1 PHARMA",letter:brand.name.slice(0,2).toUpperCase(),tone:"from-[#dce4e3] via-[#edf1ed] to-[#f7f5ef]",kind:"wellness" as const};
            return <article key={brand.id} className="group overflow-hidden rounded-[22px] border border-[#e3e4df] bg-white transition duration-300 hover:-translate-y-1 hover:border-[#c7d2d0] hover:shadow-[0_18px_42px_rgba(20,41,65,0.1)]">
              <Link href={"/vitrine/brands/"+brand.slug} aria-label={"Découvrir "+brand.name} className={`group relative block aspect-[4/3] overflow-hidden bg-gradient-to-br ${profile.tone}`}>
                <BrandHero slug={brand.slug} name={brand.name}/>
                <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#10283d]/35 via-transparent to-transparent"/>
                <span className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-full border border-white/70 bg-white/85 px-3 py-1.5 text-[9px] font-extrabold uppercase tracking-[0.14em] text-[#526a76] shadow-sm backdrop-blur-sm">
                  <BrandIcon kind={profile.kind}/>{profile.segment.split(" · ")[0]}
                </span>
                <div className="absolute bottom-4 left-4 flex min-h-[38px] max-w-[80%] sm:min-h-[52px] sm:min-w-[150px] items-center rounded-xl border border-white/80 bg-white/95 px-3 py-1.5 shadow-[0_8px_24px_rgba(15,35,50,0.12)]">
                  <BrandLogo slug={brand.slug} name={brand.name} compact/>
                </div>
                
              </Link>
              <div className="p-3 sm:p-5">
                <p className="text-[9px] font-extrabold uppercase tracking-[0.16em] text-[#a66a43]">{profile.segment}</p>
                <h3 className="mt-2 min-h-7 text-base sm:text-[21px] font-extrabold tracking-[-0.035em] text-[#142941]">{brand.name}</h3>
                <p className="mt-2 line-clamp-2 text-xs leading-5 sm:text-[13px] text-[#748188]">{brand.description||profile.focus}</p>
                <div className="mt-4 flex flex-wrap gap-2 text-xs"><span className="rounded-lg bg-[#edf1ed] px-3 py-2 font-semibold">{assortment.length} références</span></div><div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#eceeea] pt-3">
                  <Link
                    href={"/vitrine/brands/"+brand.slug}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#142941] px-4 py-2 text-xs font-extrabold text-white transition hover:bg-[#31576a]"
                  >
                    Voir la gamme <ArrowRight size={15}/>
                  </Link>
                  <Link
                    href={"/vitrine?marque="+encodeURIComponent(brand.slug)+"#contact"}
                    className="text-[10px] font-bold text-[#8b989d] underline decoration-[#cbd2cf] underline-offset-4 transition hover:text-[#31576a]"
                  >
                    Demander
                  </Link>
                </div>
              </div>
            </article>;
          })}
        </div>
      </section>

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

      <section id="contact" className="scroll-mt-28 overflow-hidden rounded-[28px] border border-[#e0e3df] bg-white shadow-[0_16px_48px_rgba(20,41,65,0.07)]">
        <div className="relative overflow-hidden bg-[#142941] px-6 py-8 text-white sm:px-10 sm:py-10">
          <div aria-hidden="true" className="absolute -right-10 -top-24 h-64 w-64 rounded-full border border-white/10"/>
          <div className="relative flex flex-wrap items-end justify-between gap-5">
            <div className="max-w-2xl">
              <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#efc39b]">On en parle ?</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-[-0.035em] sm:text-4xl">Parlons de votre prochaine implantation.</h2>
              <p className="mt-3 max-w-xl text-sm leading-7 text-white/75">Choisissez une ou plusieurs marques. Nous revenons vers vous pour qualifier votre besoin et étudier les possibilités de référencement.</p>
            </div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-white/85"><BadgeCheck size={15} className="text-[#efc39b]"/> Demande sans engagement</span>
          </div>
        </div>

        <form action={submitBrandInterest} className="p-6 sm:p-10">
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
              <p className="max-w-lg text-[11px] leading-5 text-[#7a8990]">Vos coordonnées sont utilisées pour traiter votre demande. Aucun engagement de commande n’est créé. <Link href="/politique-de-confidentialite" className="font-semibold underline underline-offset-2">Confidentialité</Link>.</p>
              <button className="inline-flex min-h-12 items-center justify-center gap-3 rounded-full bg-[#e9bd94] px-7 py-3 text-sm font-extrabold text-[#142941] shadow-sm transition hover:-translate-y-0.5 hover:bg-[#f1cda9]">
                Envoyer ma demande <ArrowRight size={17}/>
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
