"use client";

import {useState} from "react";

const logoSpritePositions:Record<string,string>={
  biodance:"50% 0%",
  medicube:"0% 50%",
  cosrx:"50% 50%",
  noto:"100% 50%",
  bloomster:"0% 100%",
  vitalora:"50% 100%",
  "vk-swiss":"100% 100%",
};

const remoteLogos:Record<string,string>={
  "beauty-of-joseon":"https://di52x3c4ntpb8.cloudfront.net/production/brands/1000062898_1754783832892.png",
  "dr-althea":"https://doctoraltheaglobal.com/cdn/shop/files/dr.alteha_75ebcb8c-e3d4-4c24-a0a4-ef60987d5a49.png?v=1738920590&width=600",
  "vk-swiss":"https://static.wixstatic.com/media/89c805_f732ebba700045888a4925b7d04d91f8~mv2.png",
};

const heroImages:Record<string,string>={
  // Visuels de gamme issus des pages produit officielles des marques (liens CDN).
  "abib":"https://cdn.shopify.com/s/files/1/0673/4397/4484/files/TrialKit_9dbb9f9f-a5ef-44cf-81a3-d0aff5f488f9.jpg?v=1769701784&width=760",
  "anua":"https://cdn.shopify.com/s/files/1/0753/1429/9158/files/anua-us-bundle-5-step-korean-skincare-set-1239193752.jpg?v=1779176470&width=760",
  "arencia":"https://cdn.shopify.com/s/files/1/0592/7400/2585/files/01_Fresh_Green_Rice_Mochi_Cleanser.png?v=1761722323&width=760",
  "celimax":"https://cdn.shopify.com/s/files/1/1021/2612/5365/files/celimax_set_winter_barrier_routine.jpg?v=1796632499&width=760",
  "round-lab":"https://cdn.shopify.com/s/files/1/0651/7656/8022/files/dokdo_trio_06152da1-ec55-4665-a97e-e23079121865.png?v=1777394588&width=760",
  "skin1004":"https://cdn.shopify.com/s/files/1/0590/4538/0253/files/skin1004-others-centella-travel-kit-1219913357.png?v=1770720429&width=760",
  "sungboon-editor":"https://cdn.shopify.com/s/files/1/0607/9551/9055/files/CollagenRejuvenationSet.jpg?v=1796715369&width=760",
  "mel-uniq":"/brand-assets/editorial/mel-uniq-gamme.jpg",
  mayilor:"/brand-assets/editorial/mayilor-gamme.jpg",
  "beauty-of-joseon":"/brand-assets/editorial/beauty-of-joseon-hero.webp",
  biodance:"https://cdn.shopify.com/s/files/1/0894/2554/3511/files/Biodance_real_deep.png?v=1769774509",
  "dr-althea":"/brand-assets/catalogue/dr-althea.webp",
  medicube:"https://cdn.shopify.com/s/files/1/0156/3905/2336/files/Group_48096714.jpg?v=1742186065",
  cosrx:"https://www.cosrx.com/cdn/shop/files/Snail_96_Promo-Image-1_1024x1024.png?v=1763519441",
  noto:"https://notocbd.com/assets/hero-oils-4IsR29eq.webp",
  bloomster:"https://www.bloomster.fr/wp-content/uploads/2024/05/Untitled-design-2.png",
  vitalora:"https://www.vitalora.fr/assets/products-hero-BuNiBZG4.png",
  "vk-swiss":"https://static.wixstatic.com/media/89c805_9ba09e205e5148a0b36ab81c2423ec4c~mv2.jpg/v1/fill/w_980%2Ch_490%2Cal_c%2Cq_85%2Cusm_0.66_1.00_0.01%2Cenc_avif%2Cquality_auto/89c805_9ba09e205e5148a0b36ab81c2423ec4c~mv2.jpg",
};

// Serve verified originals locally. Keep the brand URLs as a fallback if a file cannot load.
const localHeroes:Record<string,string>={
  "vk-swiss":"/brand-assets/catalogue/tr1-vk-swiss.jpg",
  "biodance":"/brand-assets/catalogue/tr1-biodance.jpg",
  "vitalora":"/brand-assets/catalogue/tr1-vitalora.png",
  "bloomster":"/brand-assets/catalogue/tr1-bloomster.png",
  "medicube":"/brand-assets/catalogue/tr1-medicube.jpg",
  "cosrx":"/brand-assets/catalogue/tr1-cosrx.png",
  "noto":"/brand-assets/catalogue/tr1-noto.webp",
  "abib":"/brand-assets/catalogue/tr1-abib.jpg",
  "anua":"/brand-assets/catalogue/tr1-anua.jpg",
  "arencia":"/brand-assets/catalogue/tr1-arencia.png",
  "celimax":"/brand-assets/catalogue/tr1-celimax.jpg",
  "round-lab":"/brand-assets/catalogue/tr1-round-lab.jpg",
  "skin1004":"/brand-assets/catalogue/tr1-skin1004.png",
  "sungboon-editor":"/brand-assets/catalogue/tr1-sungboon-editor.jpg",
};

const containedHeroImages=new Set(["mel-uniq","bloomster","biodance","vk-swiss","vitalora","dr-althea","abib","anua","arencia","celimax","round-lab","skin1004","sungboon-editor"]);

function catalogueHref(slug:string){
  if(slug==="cosrx")return "/vitrine/cosrx";
  if(slug==="bloomster")return "/vitrine/bloomster";
  return "/vitrine/brands/"+slug;
}

export function BrandLogo({slug,name,compact=false}:{slug:string;name:string;compact?:boolean}){
  const [failed,setFailed]=useState(false);
  const remote=remoteLogos[slug];
  const box=compact?"h-9 w-24":"h-11 w-36";
  const href=catalogueHref(slug);
  if(remote&&!failed){
    const logo=<span className={`flex ${box} shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white px-2`}>
      <img src={remote} alt={`Logo ${name}`} loading="lazy" decoding="async" onError={()=>setFailed(true)} className="max-h-full max-w-full object-contain"/>
    </span>;
    return compact?logo:<a href={href} title={`Consulter le catalogue ${name}`} aria-label={`Consulter le catalogue ${name}`} className="inline-flex shrink-0 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#31576a]">{logo}</a>;
  }
  const position=logoSpritePositions[slug];
  if(position){
    const mark=<span
      role="img"
      aria-label={`Logo ${name}`}
      className={`block ${slug==="cosrx"&&!compact?"h-11 w-24":box} shrink-0 bg-no-repeat`}
      style={{
        backgroundImage:"url('/brand-assets/brand-logos-sprite.png')",
        backgroundSize:"300% 300%",
        backgroundPosition:position,
      }}
    />;
    return compact?mark:<a href={href} title={`Consulter le catalogue ${name}`} aria-label={`Consulter le catalogue ${name}`} className="inline-flex shrink-0 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#31576a]">{mark}</a>;
  }
  const wordmark=<span className={`flex ${box} shrink-0 items-center justify-center rounded-lg bg-white px-2 font-serif text-sm font-semibold tracking-wide text-[var(--catalogue-ink)]`}>{name}</span>;
  return compact?wordmark:<a href={href} title={`Consulter le catalogue ${name}`} aria-label={`Consulter le catalogue ${name}`} className="inline-flex shrink-0 rounded-lg">{wordmark}</a>;
}

export function BrandHero({slug,name,priority=false}:{slug:string;name:string;priority?:boolean}){
  const [failed,setFailed]=useState<string[]>([]);
  const src=[localHeroes[slug],heroImages[slug]].find(url=>url&&!failed.includes(url));
  if(!src)return <div className="absolute inset-0 grid place-items-center bg-gradient-to-br from-[#e5ece7] via-[#f3eee7] to-[#e9e1d6]"><BrandLogo slug={slug} name={name} compact/></div>;
  return <img
    key={src}
    src={src}
    referrerPolicy="no-referrer"
    alt={`Visuel de la marque ${name}`}
    loading={priority?"eager":"lazy"}
    fetchPriority={priority?"high":"auto"}
    decoding="async"
    onError={()=>setFailed(previous=>previous.includes(src)?previous:[...previous,src])}
    className={"absolute inset-0 h-full w-full transition duration-500 group-hover:scale-[1.035] "+(containedHeroImages.has(slug)?"bg-white object-contain":"object-cover")}
  />;
}
