export type FacetedItem={
  id:string;brandSlug:string;brand:string;name:string;ean:string|null;format?:string|null;category?:string|null;
  cartProduct:unknown|null;composition?:{mentions:readonly string[]}|null;
};
export type OfficineFilters={query:string;brands:readonly string[];categories:readonly string[];orderableOnly:boolean};
export type FacetOption={id:string;name:string;count:number};

const normalize=(value:string)=>value.toLocaleLowerCase("fr").normalize("NFD").replace(/\p{Diacritic}/gu,"").replace(/[^a-z0-9]+/g," ").trim();
const category=(item:FacetedItem)=>(item.category??"").trim()||"Autres";
const matches=(list:readonly string[],key:string)=>!list.length||list.includes(key);

export function uniqueCatalogue<T extends FacetedItem>(...sources:T[][]):T[] {
  const items=new Map<string,T>();
  for(const source of sources)for(const item of source)if(!items.has(item.id))items.set(item.id,item);
  return [...items.values()];
}

export function prepareCatalogue<T extends FacetedItem>(items:readonly T[]) {
  return items.map(item=>({item,categoryKey:normalize(category(item)),categoryName:category(item),orderable:!!item.cartProduct,
    terms:normalize([item.name,item.brand,item.ean,item.format,item.category,...item.composition?.mentions??[]].join(" "))}));
}

export function refineCatalogue<T extends FacetedItem>(entries:ReturnType<typeof prepareCatalogue<T>>,f:OfficineFilters) {
  const words=normalize(f.query).split(" ").filter(Boolean);
  const items:T[]=[];
  const brands=new Map<string,FacetOption&{orderable:boolean}>(), categories=new Map<string,FacetOption>();
  let orderableCount=0;
  for(const row of entries){
    const brand=brands.get(row.item.brandSlug)??{id:row.item.brandSlug,name:row.item.brand,count:0,orderable:false};
    const c=categories.get(row.categoryKey)??{id:row.categoryKey,name:row.categoryName,count:0};
    brand.orderable ||= row.orderable;
    brands.set(brand.id,brand);
    categories.set(c.id,c);
    if(!words.every(w=>row.terms.includes(w)))continue;
    const brandMatch=matches(f.brands,brand.id), categoryMatch=matches(f.categories,c.id), availableMatch=!f.orderableOnly||row.orderable;
    if(categoryMatch&&availableMatch)brand.count++;
    if(brandMatch&&availableMatch)c.count++;
    if(brandMatch&&categoryMatch&&row.orderable)orderableCount++;
    if(brandMatch&&categoryMatch&&availableMatch)items.push(row.item);
  }
  return {items,orderableCount,brands:[...brands.values()].sort((a,b)=>Number(b.orderable)-Number(a.orderable)||a.name.localeCompare(b.name,"fr")),
    categories:[...categories.values()].sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name,"fr"))};
}
