// Service availability is opt-in. A new brand must not inherit a rebate.
type Benefit = {animation:boolean;formation:boolean;rfa:"althesia"|"pack"|null};
const assisted = {animation:true,formation:true,rfa:null} as const;
const althesia = {...assisted,rfa:"althesia"} as const;
const pack = {...assisted,rfa:"pack"} as const;
const byBrand:Readonly<Record<string,Benefit>>={
  "vk-swiss":assisted, "mel-uniq":assisted, mayilor:assisted,
  vitalora:althesia, bloomster:althesia, noto:althesia,
  "beauty-of-joseon":pack, biodance:pack, "dr-althea":pack, cosrx:pack, medicube:pack
};

export function brandBenefits(slug:string):Benefit|null{
  return Object.hasOwn(byBrand,slug)?byBrand[slug]:null;
}

export function rebateDescription(rfa:Benefit["rfa"]){
  if(rfa==="pack")return "La remise de fin d’année (RFA) concerne uniquement les packs K-beauty multimarques Performance et Ultra Complet, sous réserve de confirmation par TR1.";
  if(rfa==="althesia")return "La remise de fin d’année (RFA) d’Althesia dépend du chiffre d’affaires de l’année précédente. Elle est accordée en unités gratuites sur les marques référencées, sous réserve d’éligibilité.";
  return null;
}
