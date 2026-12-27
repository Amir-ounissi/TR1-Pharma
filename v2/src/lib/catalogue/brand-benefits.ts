// Animation is available throughout the catalogue except at Vog Protect. Training and RFA remain opt-in.
type Benefit = {animation:boolean;formation:boolean;rfa:"pack"|null};
const animationOnly = {animation:true,formation:false,rfa:null} as const;
const assisted = {...animationOnly,formation:true} as const;
const pack = {...assisted,rfa:"pack"} as const;
const byBrand:Readonly<Record<string,Benefit>>={
  "vk-swiss":assisted, "mel-uniq":assisted, mayilor:assisted,
  vitalora:assisted, bloomster:assisted, noto:assisted,
  "beauty-of-joseon":pack, biodance:pack, "dr-althea":pack, cosrx:pack, medicube:pack
};

export function brandBenefits(slug:string):Benefit|null{
  if(!slug||slug==="vog-protect"||slug==="vog")return null;
  return Object.hasOwn(byBrand,slug)?byBrand[slug]:animationOnly;
}

export function rebateDescription(rfa:Benefit["rfa"]){
  if(rfa==="pack")return "La remise de fin d’année (RFA) concerne uniquement les packs multimarques de soins coréens Performance et Ultra Complet. TR1 confirme votre éligibilité avant la commande.";
  return null;
}
