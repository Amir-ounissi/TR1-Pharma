import type {ShopProduct} from "./shop-header";

// Public display only; supplier names, EANs and formats are not modified.
const editorialNames:Record<string,string>={
 "8800256114665":"Zero Pore Pad 2.0",
 "8809517414315":"Zero Pore Pad Mild",
 "8800256109661":"Deep Vita C Pad",
};
const casing:Record<string,string>={pdrn:"PDRN",txa:"TXA",egf:"EGF",nad:"NAD",aha:"AHA",bha:"BHA",pha:"PHA",spf:"SPF",uv:"UV",ph:"pH",b5:"B5",c:"C",cosrx:"COSRX"};

export function storefrontName(name:string,ean?:string|null,format?:string|null){
 const override=ean?editorialNames[ean]:undefined;
 if(override)return override;
 let shown=name.trim().replace(/^\(set\)\s*/i,"Coffret · ");
 const size=format?.trim().match(/^(\d+(?:[.,]\d+)?)\s*(ml|g)$/i);
 if(size){
   const amount=size[1].replace(/[.,]/,"[.,]");
   const shorter=shown.replace(new RegExp("\\s+"+amount+"\\s*"+size[2]+"$","i"),"");
   if(shorter.trim())shown=shorter;
 }
 if(shown===shown.toUpperCase()&&shown!==shown.toLowerCase()){
   shown=shown.toLowerCase().replace(/\b[a-z][a-z0-9]*\b/g,(word,offset)=>casing[word]??(offset===0?word[0].toUpperCase()+word.slice(1):word));
 }
 return shown;
}

export function storefrontFormat(format:string|null|undefined){
 return format?.replace(/(\d)\s*ml\b/gi,"$1 ml").replace(/(\d)\s*g\b/gi,"$1 g").replace(/(\d)\s*pcs\b/gi,"$1 pièces")??"";
}

// A varied first shelf, not a claim about sales or pharmacy availability.
const featured=[
 {id:"7d152c78-118c-413d-a25c-33d22c8e605d",brand:"beauty-of-joseon",need:"Protection solaire"},
 {id:"da60d2d5-00ce-4388-a5f4-23030a91aba5",brand:"vitalora",need:"Micronutrition"},
 {id:"670bff9f-d3b4-482f-973b-1aa313e29a82",brand:"biodance",need:"Hydratation visage"},
 {ean:"3770038810014",brand:"mayilor",need:"Cheveux texturés"},
 {id:"9127cb57-312b-415e-99d3-f23989e1925d",brand:"medicube",need:"Grain de peau"},
 {id:"774e14cc-e546-4b68-857c-b51ebf0c4c6b",brand:"mel-uniq",need:"Éclat du visage"},
 {id:"a1401cc8-5ee0-4d32-9ce2-0cb6410e84b1",brand:"bloomster",need:"Micronutrition"},
 {id:"04ecbbe9-2e5b-479c-a98d-d2b888a4e8d3",brand:"vk-swiss",need:"Micronutrition"},
] as const;
type ProductKey=Pick<ShopProduct,"id"|"ean"|"brand_slug">;
const same=(product:ProductKey,item:typeof featured[number])=>product.brand_slug===item.brand&&("id" in item?product.id===item.id:product.ean===item.ean);
export function storefrontNeed(product:ProductKey){return featured.find(item=>same(product,item))?.need;}
const rank=(p:ShopProduct)=>Number(p.requestable===false)*2+Number(!p.image_url);
export function storefrontFeatured(products:ShopProduct[]){
 const picks:ShopProduct[]=[];
 const pickedIds=new Set<string>(),pickedBrands=new Set<string>();
 const add=(p:ShopProduct)=>{if(!pickedIds.has(p.id)){picks.push(p);pickedIds.add(p.id);pickedBrands.add(p.brand_slug);}};
 for(const item of featured){
   const lead=products.find(product=>same(product,item)&&product.image_url);
   if(lead)add(lead);
 }
 const rest=[...products].sort((a,b)=>rank(a)-rank(b));
 for(const product of rest)if(product.image_url&&!pickedBrands.has(product.brand_slug))add(product);
 for(const product of rest)add(product);
 return picks;
}

// A buyer may combine the brand, format and a reference in any order.
export function searchTerms(value:string){
 return value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
}
export function matchesProduct(product:ShopProduct,brand:string,terms:string[]){
 if(!terms.length)return true;
 const haystack=searchTerms([brand,product.name,storefrontName(product.name,product.ean,product.format),product.ean,product.sku,product.format,product.category,storefrontNeed(product),product.benefits,product.actives].filter(Boolean).join(" ")).join(" ");
 return terms.every(t=>haystack.includes(t));
}
