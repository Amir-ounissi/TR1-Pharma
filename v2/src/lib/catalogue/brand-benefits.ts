// Service availability is opt-in. A new brand must not inherit a rebate.
type Benefit = {animation:boolean;formation:boolean;rfa:"pack"|null};
const assisted = {animation:true,formation:true,rfa:null} as const;
const pack = {...assisted,rfa:"pack"} as const;
const byBrand:Readonly<Record<string,Benefit>>={
  "vk-swiss":assisted, "mel-uniq":assisted, mayilor:assisted,
  vitalora:assisted, bloomster:assisted, noto:assisted,
  "beauty-of-joseon":pack, biodance:pack, "dr-althea":pack, cosrx:pack, medicube:pack
};

export function brandBenefits(slug:string):Benefit|null{
  return Object.hasOwn(byBrand,slug)?byBrand[slug]:null;
}

export function rebateDescription(rfa:Benefit["rfa"]){
  if(rfa==="pack")return "La remise de fin d’année (RFA) concerne uniquement les packs multimarques de soins coréens Performance et Ultra Complet. TR1 confirme votre éligibilité avant la commande.";
  return null;
}
