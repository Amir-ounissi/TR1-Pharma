// Display data only. Never infer a dietary/certification claim from an ingredient or a product name.
export type ProductMention =
  "Vegan"|"Ingrédients véganes"|"Bio"|"Champignons bio"|"Gélule végétale"|"Sans sucres"|
  "Sans sucres ajoutés"|"Sans parfum"|"Sans sulfates"|"Contient du lait et du poisson"|"Extrait d’ashwagandha bio"|"D3 d’origine végétale"|"Sans gluten";
type Profile={mentions?:readonly ProductMention[]; ingredients?:string; actives?:string; source?:string};
export type CompositionView={ingredients:string|null;actives:string|null;mentions:readonly ProductMention[];source:string|null};
export type CompositionInput={inci?:string|null;actives?:string|null;editorial_source_url?:string|null};

const mayilorPack="https://www.mayilor.com/products/pack-rituel-capillaire";
const mayilor:Record<string,Profile>={
  "3770038810014":{mentions:["Ingrédients véganes"],actives:"Huile de rose musquée ; extrait de grenade.",source:"https://www.mayilor.com/products/shampoing-doux-a-la-rose-musquee"},
  "3770038810007":{mentions:["Ingrédients véganes"],actives:"Huile de moringa ; beurre de mangue ; huiles de passiflore et de brocoli.",source:"https://www.mayilor.com/products/creme-capillaire-au-moringa"},
  "3770038810021":{mentions:["Ingrédients véganes"],actives:"Huiles de nigelle, de coco et de ricin ; beurres de cacao et de karité ; spiruline.",source:"https://www.mayilor.com/products/masque-nourrissant-a-la-nigelle"},
  "3770038810069":{mentions:["Ingrédients véganes"],actives:"Trois formules distinctes : shampoing à la rose musquée, crème au moringa et masque à la nigelle. Les listes INCI de chaque soin sont publiées sur la fiche du coffret.",source:mayilorPack},
};
const beautyFaq="https://beautyofjoseon.com/pages/faq-products";
const mushroom=["Champignons bio","Gélule végétale"] as const;
const official:Record<string,Record<string,Profile>>={
  vitalora:{
    // Actual pack marks FR-BIO-13 and matching EANs: Vitalora supplier catalogue 09/2026, p.4 and 17.
    "3770034273042":{mentions:["Bio"],source:"https://www.vitalora.fr/education"},
    "3770034273059":{mentions:["Bio"],source:"https://www.vitalora.fr/produits"},
    "3770034273127":{actives:"Vitamines et minéraux. Détail et quantités à confirmer sur l’emballage de cette référence."},
  },
  bloomster:{
    "3770034273035":{mentions:mushroom,source:"https://www.bloomster.fr/product/boost-energy/",
      ingredients:"Extraits de cordyceps et de ginseng titré, vitamine B5 (D-pantothénate de calcium), maltodextrine (agent de charge), enveloppe de gélule en HPMC."},
    "3770019227329":{mentions:mushroom,source:"https://www.bloomster.fr/product/feel-focused/",
      actives:"Extraits de crinière de lion et de bacopa, vitamine B12. Dosage du bacopa à vérifier sur l’emballage."},
    "3770019227343":{mentions:mushroom,source:"https://www.bloomster.fr/product/relax-now/"},
    "3770019227336":{mentions:mushroom,source:"https://www.bloomster.fr/product/stay-strong/",
      ingredients:"Extrait de shiitake, extrait de racines d’échinacée, vitamine C (acide ascorbique), maltodextrine (agent de charge), enveloppe de gélule en HPMC."},
    "3770034273141":{mentions:["D3 d’origine végétale"]}, // Bloomster product sheet, p.7: lichen boreal.
  },
  "beauty-of-joseon":{
    "8809782555508":{mentions:["Vegan","Sans parfum"],source:beautyFaq},
    "8809782558905":{mentions:["Vegan","Sans parfum"],source:beautyFaq},
    "8809968130277":{mentions:["Vegan","Sans parfum"],source:beautyFaq},
    "8809968130864":{mentions:["Vegan","Sans parfum"],source:beautyFaq},
  },
  mayilor,
  "mel-uniq":{
    "3770038951304":{source:"https://meluniq.com/collections/nos-produits"},
    "3770038951410":{source:"https://meluniq.com/products/serum-bi-phase-eclat-anti-taches"},
    "3770038951441":{source:"https://meluniq.com/products/creme-sorbet-vitalite-hydratante-visage"},
    "3770038951427":{source:"https://meluniq.com/collections/nos-produits"},
  },
  "vk-swiss":{
    "7629999810969":{mentions:["Contient du lait et du poisson","Extrait d’ashwagandha bio"],source:"https://www.vk-swiss.ch/ashwagandha-ghee"},
    "7629999601949":{mentions:["Contient du lait et du poisson"],source:"https://www.vk-swiss.ch/bacopa-ghee"},
    "7629999608559":{mentions:["Contient du lait et du poisson"],source:"https://www.vk-swiss.ch/curcuma-ghee"},
    "7629999637191":{mentions:["Contient du lait et du poisson"],source:"https://www.vk-swiss.ch/shatavari-ghee"},
    "7629999731837":{mentions:["Contient du lait et du poisson"],source:"https://www.vk-swiss.ch/"},
    "7629999149366":{mentions:["Contient du lait et du poisson"],source:"https://www.vk-swiss.ch/"},
  },
  cosrx:{
    "8809416470009":{
      mentions:["Sans parfum","Sans sulfates"],
      ingredients:"Snail Secretion Filtrate; Betaine; Butylene Glycol; 1,2-Hexanediol; Sodium Polyacrylate; Phenoxyethanol; Sodium Hyaluronate; Allantoin; Ethyl Hexanediol; Carbomer; Panthenol; Arginine; Aqua/Water.",
      actives:"Filtrat de sécrétion d’escargot : 96,3 %. Hyaluronate de sodium : 1 000 ppm.",
      source:"https://www.cosrx.com/products/advanced-snail-96-mucin-power-essence",
    },
  },
  biodance:{
    "8809937361718":{mentions:["Sans parfum"],actives:"Collagène de faible poids moléculaire, acides hyaluroniques et ferments.",source:"https://biodance.com/pages/bio-collagen-real-deep-mask"},
  },
  "dr-althea":{
    "8809447256221":{mentions:["Vegan"],actives:"Niacinamide, panthénol et extrait de Centella asiatica.",source:"https://doctoraltheaofficial.com/products/dr-althea-345-relief-cream"},
  },
  "vog-protect":{
    // Same exact EAN/volume in the December supplier catalogue, p.20, not the general name alone.
    "3667373008674":{actives:"Solution saline isotonique à 0,9 % de chlorure de sodium.",source:"/documents/vog-protect-catalogue-illustre-decembre-2026.pdf#page=20"},
    "3667373008681":{actives:"Solution saline isotonique à 0,9 % de chlorure de sodium.",source:"/documents/vog-protect-catalogue-illustre-decembre-2026.pdf#page=20"},
    "4030539101240":{actives:"Solution saline isotonique à 0,9 % de chlorure de sodium.",source:"/documents/vog-protect-catalogue-illustre-decembre-2026.pdf#page=20"},
  },
};

function text(v:string|null|undefined){return v?.trim()||null;}
function sourceLink(v:string|null|undefined){
  return v&&(v.startsWith("https://")||v.startsWith("/documents/"))?v:null;
}
export function lookupProductComposition(brandSlug:string,ean:string|null,source?:CompositionInput):CompositionView|null {
  const match=ean&&Object.hasOwn(official,brandSlug)&&Object.hasOwn(official[brandSlug],ean)?official[brandSlug][ean]:undefined;
  const ingredients=text(source?.inci)??text(match?.ingredients);
  const actives=text(match?.actives)??text(source?.actives);
  const mentions=match?.mentions??[];
  if(!ingredients&&!actives&&!mentions.length)return null;
  return {ingredients,actives:actives===ingredients?null:actives,mentions,source:sourceLink(match?.source??source?.editorial_source_url)};
}
