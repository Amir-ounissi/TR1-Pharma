import "server-only";
import index from "./catalogue-index.json";
import one from "./catalogue-1.json";
import two from "./catalogue-2.json";
import three from "./catalogue-3.json";
import four from "./catalogue-4.json";
import five from "./catalogue-5.json";

export const vogHref="/vitrine/vog-protect";
export const vogPdf="/documents/vog-protect-catalogue-illustre-decembre-2026.pdf";
export const vogTextPdf="/documents/vog-protect-bareme-ht-decembre-2026.pdf";
export const vogSpreadsheet="https://www.vogprotect.fr/catalogue_vogprotect.xlsx";
export const vogSnapshot=index.date;
export const vogFamilies=index.families;
export const vogImages="/images/vog-protect/decembre-2026";
export type VogProduct={ref:string;name:string;ean:string;category:string;family:string;price:number|null;photo:string|null;gallery:string[];pcb:number|null;slug:string};
const knownPacks=new Set(["3667373008674","3667373008681","3667373011674","3667373011681"]);
const featured=["SERUMPHYSIOSTER500","SERUMPHYSIOSTERI1L","PILULIERSEMAINIER","PILULIERSEMAINX28"];
const rank=new Map(featured.map((ref,i)=>[ref,i]));
const productSlug=(ref:string)=>ref.toLowerCase().replace(/[^a-z0-9._-]/g,"-");
const supplierImage=(id:string)=>"https://www.vogprotect.fr/img/p/"+[...id].join("/")+"/"+id+"-large_default.jpg";
type SourceRow=[string,string,string,number,number,number|null,string[],number|null];
export const vogProducts:VogProduct[]=(([...one,...two,...three,...four,...five]) as SourceRow[]).map(([ref,name,ean,category,family,price,photos,pcb])=>{
 // Le fournisseur a réattribué ces références à de nouveaux EAN et retiré les anciens visuels.
 const archived=(ref==="AUTOTEST3EN1"&&ean==="6939663978514")||(ref==="BELDISQUESCOTON"&&ean==="4046871000059");
 const gallery=archived?[vogImages+"/"+ean+".jpg"]:photos.map(supplierImage);
 const cover=knownPacks.has(ean)?vogImages+"/"+ean+".webp":gallery[0]??null;
 return {ref,name,ean,category:index.categories[category],family:vogFamilies[family],price,photo:cover,gallery,pcb,slug:productSlug(ref)};
}).sort((a,b)=>(rank.get(a.ref)??Infinity)-(rank.get(b.ref)??Infinity)||a.name.localeCompare(b.name,"fr"));

export const vogPreview=vogProducts.slice(0,2);
export const vogProductHref=(item:Pick<VogProduct,"slug">)=>vogHref+"/produits/"+encodeURIComponent(item.slug);
export const vogCurrency=new Intl.NumberFormat("fr-FR",{style:"currency",currency:"EUR"});
export const vogPdfPage=(page:number)=>vogPdf+"#page="+page;

// A separate dated source: these figures are not mixed with the spreadsheet price.
export const vogTiers:Record<string,{page:number;values:[number,number][];bonus?:string}>={
 SERUMPHYSIOSTER500:{page:20,values:[[20,171],[60,159],[120,145],[300,137],[1280,135]]},
 SERUMPHYSIOSTERI1L:{page:20,values:[[12,199],[60,185],[120,180],[300,175],[576,169]]},
 PILULIERSEMAINIER:{page:46,values:[[6,249],[12,199],[24,189]],bonus:"Dès 24 unités achetées : 2 offertes, soit 1,74 € HT par unité reçue d’après le barème de décembre."},
 PILULIERSEMAINX28:{page:46,values:[[6,349],[12,319],[24,299]],bonus:"Dès 24 unités achetées : 2 offertes, soit 2,76 € HT par unité reçue d’après le barème de décembre."},
};
