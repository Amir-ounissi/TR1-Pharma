export const profiles:Record<string,{segment:string;focus:string;letter:string;tone:string;kind:"beauty"|"nutrition"|"wellness"}>={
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
  abib:{segment:"K-beauty",focus:"Sélection AMALFI 2027 · soins coréens",letter:"AB",tone:"from-[#e2e8de] via-[#f2f4ee] to-[#f8f6f1]",kind:"beauty"},
  anua:{segment:"K-beauty",focus:"Sélection AMALFI 2027 · soins coréens",letter:"AN",tone:"from-[#e5e9d8] via-[#f1f3eb] to-[#faf8f3]",kind:"beauty"},
  arencia:{segment:"K-beauty",focus:"Sélection AMALFI 2027 · soins coréens",letter:"AR",tone:"from-[#e4d8df] via-[#f2e9ed] to-[#faf7f5]",kind:"beauty"},
  celimax:{segment:"K-beauty",focus:"Sélection AMALFI 2027 · soins coréens",letter:"CE",tone:"from-[#dbe7e5] via-[#eff4f1] to-[#faf8f3]",kind:"beauty"},
  "round-lab":{segment:"K-beauty",focus:"Sélection AMALFI 2027 · soins coréens",letter:"RL",tone:"from-[#d9e8ef] via-[#ecf3f5] to-[#faf8f3]",kind:"beauty"},
  skin1004:{segment:"K-beauty",focus:"Sélection AMALFI 2027 · soins coréens",letter:"SK",tone:"from-[#eee0ca] via-[#f5efe4] to-[#faf8f3]",kind:"beauty"},
  "sungboon-editor":{segment:"K-beauty",focus:"Sélection AMALFI 2027 · soins coréens",letter:"SE",tone:"from-[#e2e7db] via-[#f0f3e8] to-[#faf8f3]",kind:"beauty"},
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

export type CatalogueUniverse="beauty"|"nutrition"|"wellness"|"supplies";
export const catalogueUniverses=[
  {value:"beauty",label:"K-beauty",hint:"Soins coréens",kind:"beauty"},
  {value:"nutrition",label:"Micronutrition",hint:"Compléments alimentaires",kind:"nutrition"},
  {value:"wellness",label:"Beauté & bien-être",hint:"Visage et capillaire",kind:"wellness"},
  {value:"supplies",label:"Fournitures",hint:"Matériel et hygiène",kind:"supplies"},
] as const;
export function isCatalogueUniverse(value:unknown):value is CatalogueUniverse{
  return catalogueUniverses.some(universe=>universe.value===value);
}
export function catalogueUniverseFor(slug:string):CatalogueUniverse{
  if(slug==="vog-protect")return "supplies";
  return profiles[slug]?.kind??"wellness";
}
