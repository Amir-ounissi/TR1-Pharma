// Display data only. Never infer a dietary/certification claim from an ingredient or a product name.
export type ProductMention =
  "Vegan"|"Ingrédients véganes"|"Bio"|"Champignons bio"|"Gélule végétale"|"Sans sucres"|
  "Sans sucres ajoutés"|"Sans parfum"|"Sans sulfates"|"Contient du lait et du poisson"|"Extrait d’ashwagandha bio"|"D3 d’origine végétale"|"Sans gluten";
type Profile={mentions?:readonly ProductMention[];ingredients?:string;actives?:string;source?:string;verificationNote?:string;ignoreEditorialIngredients?:boolean};
type ProductDeclaration={id:string;actives:readonly string[];excipients:readonly string[];additives:readonly string[]};
export type CompositionView={ingredients:string|null;actives:string|null;mentions:readonly ProductMention[];source:string|null;
  declaration?:ProductDeclaration;verificationNote?:string};
export type CompositionInput={inci?:string|null;actives?:string|null;editorial_source_url?:string|null};

// DGAL Compl’Alim publication, snapshot 2026-12-07; exact product name/brand/form
// cross-checked against the September 2026 supplier EAN grid. Not an ordered label list.
const declarations:Record<string,Record<string,ProductDeclaration>>={
  "vitalora": {
    "3770034273080": {
      "id": "372582",
      "actives": [
        "Bisglycinate de magnésium"
      ],
      "excipients": [
        "Farine de noix de coco",
        "maltodextrine"
      ],
      "additives": [
        "E470b",
        "E464"
      ]
    },
    "3770034273172": {
      "id": "347187",
      "actives": [
        "Ubiquinone"
      ],
      "excipients": [
        "Farine de noix de coco"
      ],
      "additives": [
        "E464",
        "E414"
      ]
    },
    "3770034273059": {
      "id": "339944",
      "actives": [
        "Spirulina platensis (Gomont) Geitler (plante entière)"
      ],
      "excipients": [],
      "additives": []
    },
    "3770034273066": {
      "id": "339950",
      "actives": [
        "Huile de poisson"
      ],
      "excipients": [
        "Gélatine de poisson"
      ],
      "additives": [
        "E306",
        "E392",
        "E422"
      ]
    },
    "3770034273158": {
      "id": "339966",
      "actives": [
        "Shilajit"
      ],
      "excipients": [
        "amidon de riz",
        "Farine de noix de coco"
      ],
      "additives": [
        "E464"
      ]
    },
    "3770034273134": {
      "id": "339939",
      "actives": [
        "Crocus sativus L. (stigmates)",
        "Bacopa monnieri (L.) Wettst. (feuille)"
      ],
      "excipients": [
        "maltodextrine"
      ],
      "additives": [
        "E464"
      ]
    },
    "3770034273110": {
      "id": "339935",
      "actives": [
        "Bisglycinate de zinc"
      ],
      "excipients": [
        "maltodextrine"
      ],
      "additives": [
        "E470b",
        "E464"
      ]
    },
    "3770034273103": {
      "id": "339933",
      "actives": [
        "Bisglycinate ferreux"
      ],
      "excipients": [
        "maltodextrine"
      ],
      "additives": [
        "E470b",
        "E464"
      ]
    },
    "3770034273042": {
      "id": "339930",
      "actives": [
        "Withania somnifera (L.) Dunal (racine)"
      ],
      "excipients": [],
      "additives": [
        "E464"
      ]
    },
    "3770034273097": {
      "id": "339927",
      "actives": [
        "Acide L-ascorbique",
        "Collagène marin",
        "acide hyaluronique"
      ],
      "excipients": [],
      "additives": [
        "E464"
      ]
    },
    "3770034273127": {
      "id": "339958",
      "actives": [
        "Laminaria digitata (Hudson) J.V.Lamouroux (thalle)",
        "Ménaquinone",
        "Méthylcobalamine",
        "D-biotine",
        "L-méthylfolate de calcium",
        "Acétate de rétinyle",
        "Mononitrate de thiamine",
        "Pyridoxal 5'-phosphate",
        "Riboflavine 5'-phosphate",
        "Cholécalciférol",
        "D-pantothénate de calcium",
        "L-sélénométhionine",
        "Mélange de tocophérols",
        "Nicotinamide",
        "Bisglycinate de zinc",
        "Acide L-ascorbique",
        "Myo-inositol"
      ],
      "excipients": [],
      "additives": [
        "E464"
      ]
    }
  },
  "bloomster": {
    "3770034273141": {
      "id": "340803",
      "actives": [
        "Ménaquinone",
        "Cholécalciférol"
      ],
      "excipients": [
        "huile de noix de coco fractionnée"
      ],
      "additives": []
    },
    "3770019227343": {
      "id": "331762",
      "actives": [
        "Grifola frondosa(Dicks.) Gray (fruit)",
        "Melissa officinalis L. (feuille)",
        "Chlorhydrate de pyridoxine"
      ],
      "excipients": [
        "maltodextrine"
      ],
      "additives": [
        "E464"
      ]
    }
  }
};

const mayilorPack="https://www.mayilor.com/products/pack-rituel-capillaire";
const mayilor:Record<string,Profile>={
  "3770038810014":{ingredients:"STEARIC ACID ; SODIUM LAUROYL GLUTAMATE ; DECYL GLUCOSIDE ; SODIUM COCOYL GLUTAMATE ; ROSA CANINA SEED OIL ; LACTIC ACID ; LAVANDULA ANGUSTIFOLIA OIL ; PUNICA GRANATUM EXTRACT ; TAPIOCA STARCH ; OLIVE OIL DECYL ESTERS ; SQUALANE ; ARACHIDYL/BEHENYL ALCOHOL ; OPUNTIA FICUS-INDICA SEED OIL ; CANANGA ODORATA FLOWER OIL ; ARACHIDYL/BEHENYL BETAINATE ESYLATE ; TOCOPHEROL ; GARDENIA FLORIDA FRUIT EXTRACT ; MALTODEXTRIN ; HELIANTHUS ANNUUS SEED OIL ; BENZYL BENZOATE ; BENZYL SALICYLATE ; FARNESOL ; GERANIOL ; LIMONENE ; LINALOOL ; BETA-CARYOPHYLLENE ; CAMPHOR ; CANANGA ODORATA OIL/EXTRACT ; GERANYL ACETATE ; LAVANDULA OIL/EXTRACT ; LINALYL ACETATE ; PINENE ; TERPINEOL.",mentions:["Ingrédients véganes"],actives:"Huile de rose musquée ; extrait de grenade.",source:"https://www.mayilor.com/products/shampoing-douceur-a-la-rose-musquee"},
  "3770038810007":{ingredients:"ARACHIDYL/BEHENYL ALCOHOL ; TAPIOCA STARCH ; HYDROGENATED OLIVE OIL STEARYL ESTERS ; ARACHIDYL/BEHENYL BETAINATE ESYLATE ; PASSIFLORA EDULIS SEED OIL ; BRASSICA OLERACEA ITALICA SEED OIL ; MORINGA OLEIFERA SEED OIL ; MANGIFERA INDICA SEED BUTTER ; PARFUM ; POLYGLYCERYL-4 OLEATE ; SORBITAN OLIVATE ; CETEARYL OLIVATE ; MARIS SAL ; CORYLUS AVELLANA SEED OIL ; LACTIC ACID ; OLIVE OIL DECYL ESTERS ; SQUALANE ; TOCOPHEROL ; HELIANTHUS ANNUUS SEED OIL ; VANILLIN.",mentions:["Ingrédients véganes"],actives:"Huile de moringa ; beurre de mangue ; huiles de passiflore et de brocoli.",source:"https://www.mayilor.com/products/creme-restructurante-au-moringa"},
  "3770038810021":{ingredients:"ARACHIDYL/BEHENYL ALCOHOL ; TAPIOCA STARCH ; HYDROGENATED OLIVE OIL STEARYL ESTERS ; ARACHIDYL/BEHENYL BETAINATE ESYLATE ; COCOS NUCIFERA OIL ; POLYGLYCERYL-4 OLEATE ; NIGELLA SATIVA SEED OIL ; THEOBROMA CACAO SEED BUTTER ; RICINUS COMMUNIS SEED OIL ; PARFUM ; SORBITAN OLIVATE ; CETEARYL OLIVATE ; LACTIC ACID ; MARIS SAL ; OLIVE OIL DECYL ESTERS ; SQUALANE ; BUTYROSPERMUM PARKII BUTTER UNSAPONIFIABLES ; BUTYROSPERMUM PARKII BUTTER ; SPIRULINA MAXIMA POWDER ; TOCOPHEROL ; HELIANTHUS ANNUUS SEED OIL ; LIMONENE ; CITRUS AURANTIUM PEEL OIL ; LINALOOL ; VANILLIN ; PINENE ; TERPINEOL.",mentions:["Ingrédients véganes"],actives:"Huiles de nigelle, de coco et de ricin ; beurres de cacao et de karité ; spiruline.",source:"https://www.mayilor.com/products/masque-reparateur-a-la-nigelle"},
  "3770038810069":{mentions:["Ingrédients véganes"],actives:"Trois formules distinctes : shampoing à la rose musquée, crème au moringa et masque à la nigelle. Les listes INCI de chaque soin sont publiées sur la fiche du coffret.",source:mayilorPack},
};
const beautyFaq="https://beautyofjoseon.com/pages/faq-products";
const mushroom=["Champignons bio","Gélule végétale"] as const;
const official:Record<string,Record<string,Profile>>={
  vitalora:{
    // Actual pack marks FR-BIO-13 and matching EANs: Vitalora supplier catalogue 09/2026, p.4 and 17.
    "3770034273042":{mentions:["Bio"],source:"https://www.vitalora.fr/education"},
    "3770034273059":{mentions:["Bio"],source:"https://www.vitalora.fr/produits"},
    "3770034273196":{actives:"Créatine monohydrate micronisée."},
    "3770034273073":{actives:"Extrait de curcuma TurmiPure Gold® indiqué dans le support de formation du fabricant."},
    "3770034273189":{actives:"La marque présente la berbérine, la cannelle, le gymnema, le mûrier blanc et le chrome comme ingrédients principaux."},
    "3770034273165":{actives:"Vitamine C sous forme liposomale."},
    "3770034273127":{actives:"Vitamines et minéraux. Détail et quantités à confirmer sur l’emballage de cette référence."},
  },
  bloomster:{
    "3770034273035":{mentions:mushroom,source:"https://www.bloomster.fr/product/boost-energy/",
      ingredients:"Extraits de cordyceps et de ginseng titré, vitamine B5 (D-pantothénate de calcium), maltodextrine (agent de charge), enveloppe de gélule en HPMC."},
    "3770019227329":{mentions:mushroom,source:"https://www.bloomster.fr/product/feel-focused/",
      actives:"Extraits de crinière de lion et de bacopa, vitamine B12.",ignoreEditorialIngredients:true,
      verificationNote:"La teneur en bacopa et la forme de vitamine B12 sont à vérifier sur l’emballage. Les sources disponibles divergent."},
    "3770019227343":{mentions:mushroom,source:"https://www.bloomster.fr/product/relax-now/"},
    "3770019227336":{mentions:mushroom,source:"https://www.bloomster.fr/product/stay-strong/",
      ingredients:"Extrait de shiitake, extrait de racines d’échinacée, vitamine C (acide ascorbique), maltodextrine (agent de charge), enveloppe de gélule en HPMC."},
    "3770034273141":{mentions:["D3 d’origine végétale"]}, // Bloomster product sheet, p.7: lichen boreal.
  },
  noto:{
    "3770019227305":{actives:"Isolat de cannabidiol (CBD) et poudre de riz, indiqués par la marque.",
      source:"https://notocbd.com/produit/shampoing-sec-cbd-cheveux-clairs"},
    "3770019227312":{actives:"Isolat de cannabidiol (CBD) et poudre de riz, indiqués par la marque.",
      source:"https://notocbd.com/produit/shampoing-sec-cbd-cheveux-fonces"},
  },
  "beauty-of-joseon":{
    "8809738316993":{ingredients:"AQUA ; BUTYLENE GLYCOL ; GLYCERIN ;  1,2-HEXANEDIOL ; METHYL TRIMETHICONE ; PHASEOLUS ANGULARIS SEED EXTRACT ; ACRYLATES/C10-30 ALKYL ACRYLATE CROSSPOLYMER ; TROMETHAMINE ; GLYCERYL GLUCOSIDE ; C12-14 ALKETH-12 ; MALTODEXTRIN ; AMMONIUM ACRYLOYLDIMETHYLTAURATE/VP COPOLYMER ; DIMETHICONE/VINYL DIMETHICONE CROSSPOLYMER ; DIMETHICONE CROSSPOLYMER ; ETHYLHEXYLGLYCERIN ; BETAINE ; PANTHENOL ; ALLANTOIN ; DIPOTASSIUM GLYCYRRHIZATE ; POLYQUATERNIUM-51 ; XANTHAN GUM ; DISODIUM EDTA ; GLYCERYL ACRYLATE/ACRYLIC ACID COPOLYMER ; DIOSCOREA JAPONICA ROOT EXTRACT ; GLUCOSE ; SODIUM CITRATE ; BETA-GLUCAN ; HYDROLYZED CORN STARCH ; CITRIC ACID ; SUCROSE ; MAGNESIUM ASCORBYL PHOSPHATE ; CAPRYLYL GLYCOL ; HELIANTHUS ANNUUS (SUNFLOWER) SEED OIL ; TOCOPHEROL ; CYANOCOBALAMIN ; GLYCINE ; SERINE ; GLUTAMIC ACID ; ASPARTIC ACID ; LEUCINE ; ACETYL HEXAPEPTIDE-8 ; ALANINE ; LYSINE ; ARGININE ; TYROSINE ; PHENYLALANINE ; PROLINE ; THREONINE ; VALINE ; ISOLEUCINE ; HISTIDINE ; CYSTEINE ; METHIONINE ; PHOSPHORIC ACID ; ASCORBIC ACID ; SH-OLIGOPEPTIDE-1 ; SH-OLIGOPEPTIDE-2 ; SH-POLYPEPTIDE-1.",source:"https://fr.beautyofjoseon.com/products/red-bean-water-gel"},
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
    "8809416470184":{ingredients:"Hippophae Rhamnoides Water ; Butylene Glycol ; Glycerin ;  1,2-Hexanediol ; Sodium Hyaluronate ; Panthenol ; Ethyl Hexanediol.",source:"https://b2c.cosrx.com/products/hyaluronic-acid-hydra-power-essence"},
    "8809416470009":{
      mentions:["Sans parfum","Sans sulfates"],
      ingredients:"Snail Secretion Filtrate; Betaine; Butylene Glycol; 1,2-Hexanediol; Sodium Polyacrylate; Phenoxyethanol; Sodium Hyaluronate; Allantoin; Ethyl Hexanediol; Carbomer; Panthenol; Arginine; Aqua/Water.",
      actives:"Filtrat de sécrétion d’escargot : 96,3 %. Hyaluronate de sodium : 1 000 ppm.",
      source:"https://www.cosrx.com/pages/advanced-snail-96-mucin-power-essence",
    },
  },
  biodance:{
    "8809937361718":{mentions:["Sans parfum"],actives:"Collagène de faible poids moléculaire, acides hyaluroniques et ferments.",source:"https://biodance.com/pages/bio-collagen-real-deep-mask"},
  },
  "dr-althea":{
    "8809447256795":{
      source:"https://doctoraltheaglobal.com/products/dralthea-147_barrier_cream",ignoreEditorialIngredients:true,
      verificationNote:"La marque publie une liste INCI en ligne. Vérifiez la formule de la version correspondant à votre boîte."},
    "8809447256221":{mentions:["Vegan"],actives:"Niacinamide, panthénol et extrait de Centella asiatica.",source:"https://doctoraltheaglobal.com/products/345-relief-cream"},
  },
  "vog-protect":{
    "3587742212016":{mentions:["Vegan"],source:"https://www.vogprotect.fr/12917-serum-anti-poches-concombre-l-action-paris.html",
      actives:"Extraits de concombre et de camomille ; acétyl tétrapeptide-5.",
      ingredients:"Aqua (Water) ; Propanediol ; Pentylene Glycol ; Butylene Glycol ; Levulinic Acid ; Xanthan Gum ; Sodium Benzoate ; Sodium Levulinate ; Glycerin ; Propylene Glycol ; Sodium Hydroxide ; Chamomilla Recutita (Matricaria) Flower Extract ; Acetyl Tetrapeptide-5 ; Cucumis Sativus (Cucumber) Fruit Extract."},
    "3587742212030":{source:"https://www.vogprotect.fr/12908-gel-fortifiant-cils-l-action-paris.html",
      actives:"Eau de bleuet ; extraits de graines de haricot mungo et de trèfle.",
      ingredients:"Aqua (Water) ; Propylene Glycol ; PVP ; Glyceryl Caprylate ; Polysorbate 20 ; Centaurea Cyanus (Cornflower) Flower Water ; Glycerin ; Carbomer ; Tocopheryl Acetate ; Glyceryl Undecylenate ; Sodium Hydroxide ; Vigna Radiata Seed Extract ; Trifolium Pratense (Clover) Extract ; Potassium Sorbate ; Sodium Benzoate."},
    // Same exact EAN/volume in the December supplier catalogue, p.20, not the general name alone.
    "3667373008674":{actives:"Solution saline isotonique à 0,9 % de chlorure de sodium.",source:"https://www.vogprotect.fr/15354-serum-physiologique-physiopharma-sterile-flacon-1000ml-pal-576-pcs.html"},
    "3667373008681":{actives:"Solution saline isotonique à 0,9 % de chlorure de sodium.",source:"https://www.vogprotect.fr/15353-serum-physiologique-physiopharma-mif-flacon-500ml-pal-1280-pcs.html"},
    "4030539101240":{actives:"Solution saline isotonique à 0,9 % de chlorure de sodium."},
  },
};

function text(v:string|null|undefined){return v?.trim()||null;}
function sourceLink(v:string|null|undefined){
  return v&&(v.startsWith("https://")||v.startsWith("/documents/"))?v:null;
}
export function lookupProductComposition(brandSlug:string,ean:string|null,source?:CompositionInput):CompositionView|null {
  const match=ean&&Object.hasOwn(official,brandSlug)&&Object.hasOwn(official[brandSlug],ean)?official[brandSlug][ean]:undefined;
  const declaration=ean&&Object.hasOwn(declarations,brandSlug)&&Object.hasOwn(declarations[brandSlug],ean)?declarations[brandSlug][ean]:undefined;
  const verificationNote=match?.verificationNote;
  // Curated exact-EAN INCI outranks older published rows. On a conflict, do not mix the versions.
  const ingredients=text(match?.ingredients)??(match?.ignoreEditorialIngredients?null:text(source?.inci));
  const actives=text(match?.actives)??(match?.ignoreEditorialIngredients?null:text(source?.actives));
  const mentions=match?.mentions??[];
  if(!ingredients&&!actives&&!mentions.length&&!declaration&&!verificationNote)return null;
  return {ingredients,actives:actives===ingredients?null:actives,mentions,source:sourceLink(match?.source??source?.editorial_source_url),
    ...(declaration?{declaration}:{}),...(verificationNote?{verificationNote}:{})};
}
