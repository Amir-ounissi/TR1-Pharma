export type Amount = number | string | null | undefined;
export type RateTier = {min_qty: number; price_ht: Amount; free_qty?: number};
export type OfficineProduct = {
  id: string; brand_slug: string; name: string; format?: string|null; image_url?: string|null;
  price_ht: Amount; retail_ttc?: Amount; vat_rate?: Amount; min_qty: number; qty_step: number;
  tiers: RateTier[]; exact?: boolean;
};
export type TradeTerms = {
  minimum_order_units?: number|null; minimum_order_ht?: Amount;
  shipping_fee_ht?: Amount; free_shipping_from_ht?: Amount;
};
export type OfficineBrand = {slug:string; name:string; terms?:TradeTerms|null};
export type FreightGroup = {name:string; brands:string[]; franco?:Record<string,number>};
export type CartQuantities = Record<string,number>;

const maxQuantity = 5000;
function decimal(value:Amount) {
  if(value==null || (typeof value==="string"&&!value.trim()))return null;
  const n=Number(value);
  return Number.isFinite(n)&&n>=0 ? n:null;
}
export function cartCents(value:Amount) {
  const n=decimal(value);
  if(n===null||n>1000000)return null;
  return Math.round(n*100);
}
export function allowedBatch(product:OfficineProduct, raw:number) {
  const min=product.min_qty, step=product.qty_step;
  if(!Number.isSafeInteger(min)||!Number.isSafeInteger(step)||min<1||min>maxQuantity||step<1||step>maxQuantity)return null;
  return min+Math.ceil((Math.max(min,raw)-min)/step)*step;
}
export function priceChoices(product:OfficineProduct) {
  const minimum=allowedBatch(product,product.min_qty);
  const base=cartCents(product.price_ht);
  if(minimum===null||base===null||base<=0)return [];
  const tiers=product.tiers.flatMap(t=>{
    const unit=cartCents(t.price_ht), q=Number(t.min_qty), free=Number(t.free_qty??0);
    return unit!==null&&unit>0&&Number.isSafeInteger(q)&&q>=minimum&&q<=maxQuantity&&Number.isSafeInteger(free)&&free>=0&&free<=maxQuantity
      ?[{threshold:q,unit,free}]:[];
  }).sort((a,b)=>a.threshold-b.threshold);
  const raw=[{threshold:minimum,unit:base,free:0},...tiers];
  const steps=new Map<number,{qty:number;unit:number;free:number}>();
  for(const t of raw){
    const qty=allowedBatch(product,t.threshold);
    if(qty===null||qty>maxQuantity|| (product.exact&&qty!==t.threshold))continue;
    steps.set(qty,{qty,unit:t.unit,free:qty===t.threshold?t.free:0});
  }
  return [...steps.values()].map(step=>{
    const cost=step.qty*step.unit, delivered=step.qty+step.free;
    const vat=decimal(product.vat_rate), retail=cartCents(product.retail_ttc);
    const revenue=vat!==null&&vat<=100&&retail!==null&&retail>0?Math.round(delivered*retail/(1+vat/100)):null;
    return {...step,cost,effective:Math.round(cost/delivered),revenue,margin:revenue===null?null:revenue-cost,discount:Math.round(10000*(1-step.unit/base))};
  });
}
export function cartLine(product:OfficineProduct, qty:number) {
  const levels=priceChoices(product), productQty=Number(qty);
  const valid=Number.isSafeInteger(productQty)&&productQty>=product.min_qty&&productQty<=maxQuantity&&allowedBatch(product,productQty)===productQty;
  const level=valid?levels.findLast(x=>product.exact?x.qty===productQty:x.qty<=productQty):undefined;
  const error=!valid||!level;
  const next=levels.find(x=>x.qty>productQty);
  const base=cartCents(product.price_ht);
  const free=level?.qty===productQty?level.free:0;
  const vat=decimal(product.vat_rate), retail=cartCents(product.retail_ttc);
  const cost=level?level.unit*productQty:0;
  const revenue=level&&vat!==null&&vat<=100&&retail!==null&&retail>0?Math.round(retail*(productQty+free)/(1+vat/100)):null;
  const margin=revenue===null?null:revenue-cost;
  let suggestion=null;
  if(level&&next&&next.effective<Math.round(cost/(productQty+free))){
    const moreMargin=next.margin===null||margin===null?null:next.margin-margin;
    if(moreMargin===null||moreMargin>0)suggestion={
      productId:product.id,name:product.name,unitDelta:next.qty-productQty,target:next.qty,
      addedCost:next.cost-cost,moreMargin,discount:next.discount,free:next.free,
      revenueDelta:revenue===null||next.revenue===null?null:next.revenue-revenue,
      currentEffective:Math.round(cost/(productQty+free)),nextEffective:next.effective,
    };
  }
  return {product,qty:productQty,error,unit:level?.unit??base,cost,revenue,free,margin,suggestion,levels};
}

type CartLine = ReturnType<typeof cartLine>;
type CartSuggestion = NonNullable<CartLine["suggestion"]>;
export type MarginComparison = {
  scope:"brand"|"product"; current:number; projected:number; currentRate:number;
  projectedRate:number; relativeGain:number|null;
};

function compareMargin(current:number|null,revenue:number|null,line:CartLine,suggestion:CartSuggestion):MarginComparison|null {
  if(suggestion.moreMargin===null||suggestion.revenueDelta===null)return null;
  const complete=current!==null&&revenue!==null;
  const margin=complete?current:line.margin;
  const sales=complete?revenue:line.revenue;
  if(margin===null||sales===null||sales<=0)return null;
  const projected=margin+suggestion.moreMargin, projectedSales=sales+suggestion.revenueDelta;
  if(projectedSales<=0)return null;
  return {scope:complete?"brand":"product",current:margin,projected,
    currentRate:100*margin/sales,projectedRate:100*projected/projectedSales,
    relativeGain:margin>0?100*suggestion.moreMargin/margin:null};
}

export function guidedCart(products:OfficineProduct[], brands:OfficineBrand[], selection:CartQuantities, freight:FreightGroup[]=[]) {
  const groups=brands.flatMap(brand=>{
    const lines=products.filter(p=>p.brand_slug===brand.slug&&Number(selection[p.id])>0).map(p=>cartLine(p,Number(selection[p.id])));
    if(!lines.length)return [];
    const valid=lines.filter(x=>!x.error);
    const amount=valid.reduce((sum,x)=>sum+x.cost,0), paid=valid.reduce((sum,x)=>sum+x.qty,0);
    const unitsMin=decimal(brand.terms?.minimum_order_units), valueMin=cartCents(brand.terms?.minimum_order_ht);
    const unitsLeft=unitsMin===null?null:Math.max(0,unitsMin-paid), valueLeft=valueMin===null?null:Math.max(0,valueMin-amount);
    const invalid=lines.some(x=>x.error), allPriced=!invalid&&valid.every(x=>x.revenue!==null);
    const revenue=allPriced?valid.reduce((sum,x)=>sum+(x.revenue??0),0):null;
    const margin=revenue===null?null:revenue-amount;
    const suggestions=valid.flatMap(line=>line.suggestion?[{...line.suggestion,comparison:compareMargin(margin,revenue,line,line.suggestion)}]:[])
      .sort((a,b)=>Number(b.comparison!==null)-Number(a.comparison!==null)||a.addedCost-b.addedCost||(b.moreMargin??-1)-(a.moreMargin??-1));
    return [{brand,lines,amount,paid,free:valid.reduce((sum,x)=>sum+x.free,0),invalid,revenue,margin,
      unitsMin,valueMin,unitsLeft,valueLeft,hasMinimum:unitsMin!==null||valueMin!==null,
      minimumReached:!invalid&&(unitsMin!==null||valueMin!==null)&&(unitsLeft??0)===0&&(valueLeft??0)===0,
      suggestion:suggestions[0]??null}];
  });
  const handled=new Set<string>();
  const shipping=freight.flatMap(group=>{
    const present=groups.filter(g=>group.brands.includes(g.brand.slug)&&!handled.has(g.brand.slug));
    if(!present.length||(present.length===1&&group.franco?.["1"]===undefined))return [];
    present.forEach(g=>handled.add(g.brand.slug));
    const valid=present.every(g=>!g.invalid), amount=present.reduce((sum,g)=>sum+g.amount,0);
    const threshold=group.franco?.[String(present.length)]??null;
    return [{name:group.name,brandSlugs:present.map(g=>g.brand.slug),labels:present.map(g=>g.brand.name),amount,threshold,left:!valid||threshold===null?null:Math.max(0,threshold-amount),fee:present.length===1?cartCents(present[0].brand.terms?.shipping_fee_ht):null,valid}];
  });
  for(const g of groups.filter(g=>!handled.has(g.brand.slug))){
    const threshold=cartCents(g.brand.terms?.free_shipping_from_ht);
    shipping.push({name:g.brand.name,brandSlugs:[g.brand.slug],labels:[g.brand.name],amount:g.amount,threshold,left:g.invalid||threshold===null?null:Math.max(0,threshold-g.amount),fee:cartCents(g.brand.terms?.shipping_fee_ht),valid:!g.invalid});
  }
  return {groups,shipping,amount:groups.reduce((sum,g)=>sum+g.amount,0),paid:groups.reduce((sum,g)=>sum+g.paid,0),free:groups.reduce((sum,g)=>sum+g.free,0),
    invalid:groups.some(g=>g.invalid),knownMinimumBlocked:groups.some(g=>(g.unitsLeft??0)>0||(g.valueLeft??0)>0),
    revenuesComplete:groups.length>0&&groups.every(g=>g.revenue!==null),revenue:groups.reduce((sum,g)=>sum+(g.revenue??0),0),
    references:groups.reduce((sum,g)=>sum+g.lines.length,0)};
}
