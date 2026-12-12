export type ProductDuration={kind:"box"|"course";label:string};
export type DisplayFormat={format:string|null;duration:ProductDuration|null};

// These catalogue feeds preserve the supplier’s stated coverage in the format field.
// Never infer a daily dose, a recommended course or a treatment duration.
const documentedFeeds=new Set(["vitalora","bloomster","vk-swiss","noto"]);
const labelPattern=/^(?:(cure|durée de la cure)\s*(?:(?:de|:)\s*)?|(?:environ\s+)?)((?:\d{1,3}(?:\s*à\s*\d{1,3})?)\s*(?:jours?|semaines?|mois))$/i;

// Exact reference coverage from the manufacturer files: Vitalora 09/2026 pp.3–20
// and Althesia 09/2026 pp.4–5 & 8–11; Bloomster technical catalogue pp.3–7;
// VK SWISS SKU coverage only where sources do not conflict. These are box durations, not cures.
const coverage:Record<string,Record<string,string>>={
  vitalora:{
    "3770034273097":"1 mois","3770034273042":"1 mois","3770034273134":"1 mois",
    "3770034273172":"1 à 2 mois","3770034273226":"20 à 40 jours","3770034273219":"1 mois",
    "3770034273196":"2 mois","3770034273073":"1 mois","3770034273103":"2 mois",
    "3770034273202":"1 mois","3770034273189":"1 mois","3770034273080":"1 mois",
    "3770034273127":"1 mois","3770034273066":"1 mois","3770034273158":"1 à 2 mois",
    "3770034273059":"1 mois","3770034273165":"1 mois","3770034273110":"2 mois",
  },
  bloomster:{
    "3770034273035":"4 semaines","3770019227329":"4 semaines","3770019227343":"4 semaines",
    "3770019227336":"4 semaines","3770034273141":"15 semaines",
  },
  "vk-swiss":{
    "7629999637191":"30 jours","7629999731837":"30 jours","7629999149366":"30 jours",
  },
  noto:{"3770019227558":"1 mois","3770019227565":"1 mois","3770019227572":"1 mois"},
};

// Same pack in France and Switzerland. Compl’Alim and the brand site disagree on daily use.
const vkDurationToVerify=new Set(["7629999810969","7629999601949","7629999608559"]);
export function readProductDuration(brand:string,format:string|null|undefined,ean?:string|null):DisplayFormat {
  const clean=format?.trim()||null;
  if(brand==="vk-swiss"&&ean&&vkDurationToVerify.has(ean))return {format:"30 gélules",duration:null};
  if(!documentedFeeds.has(brand))return {format:clean,duration:null};
  const verified=ean?coverage[brand]?.[ean]:undefined;
  const fallback:ProductDuration|null=verified?{kind:"box",label:verified}:null;
  const separator=clean?.match(/\s*[·—–|]\s*|\s+[-/]\s+/g);
  if(!clean||!separator?.length)return {format:clean,duration:fallback};
  const last=separator.at(-1)!;
  const index=clean.lastIndexOf(last);
  const base=clean.slice(0,index).trim(), part=clean.slice(index+last.length).trim();
  const duration=part.match(labelPattern);
  if(!base||!duration||!/[0-9]/.test(base)||!/\b(gélules?|capsules?|comprimés?|sachets?|doses?|poudres?|ampoules?|ml|g|pulvérisations?)\b/i.test(base))return {format:clean,duration:fallback};
  const label=duration[2].replace(/\s+/g," ").trim().toLowerCase();
  const explicit={kind:duration[1]?"course" as const:"box" as const,label:part.toLowerCase().startsWith("environ ")?"environ "+label:label};
  return {format:base,duration:explicit.kind==="course"?explicit:fallback??explicit};
}
