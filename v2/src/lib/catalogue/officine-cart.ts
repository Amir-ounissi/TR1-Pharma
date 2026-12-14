export type Amount = number | string | null | undefined;
export type RateTier = {min_qty: number; price_ht: Amount; free_qty?: number; offerQuantity?: boolean};
export type OfficineProduct = {
  id: string; brand_slug: string; name: string; ean?: string|null; format?: string|null; image_url?: string|null;
  price_ht: Amount; retail_ttc?: Amount; vat_rate?: Amount; min_qty: number; qty_step: number;
  tiers: RateTier[]; exact?: boolean; freightClass?:"vog-serum"|"vog-special";
};
export type TradeTerms = {
  minimum_order_units?: number|null; minimum_order_ht?: Amount;
  shipping_fee_ht?: Amount; free_shipping_from_ht?: Amount;
};
export type ImplantationOffer={
  productIds:string[];minimumPaid:number;unitsPerReference:number;giftPerReference:number;
};
export type OfficineBrand = {slug:string; name:string; terms?:TradeTerms|null; implantation?:ImplantationOffer; vogFreight?:boolean};
export type BasketOptions = {reorderBrands?:string[]};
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
      ?[{threshold:q,unit,free,offerQuantity:t.offerQuantity===true}]:[];
  }).sort((a,b)=>a.threshold-b.threshold);
  const raw=[{threshold:minimum,unit:base,free:0,offerQuantity:false},...tiers];
  const steps=new Map<number,{qty:number;unit:number;free:number;offerQuantity:boolean}>();
  for(const t of raw){
    const qty=t.offerQuantity?t.threshold:allowedBatch(product,t.threshold);
    if(qty===null||qty>maxQuantity|| (product.exact&&qty!==t.threshold))continue;
    steps.set(qty,{qty,unit:t.unit,free:qty===t.threshold?t.free:0,offerQuantity:t.offerQuantity&&qty!==minimum});
  }
  return [...steps.values()].sort((a,b)=>a.qty-b.qty).map(step=>{
    const cost=step.qty*step.unit, delivered=step.qty+step.free;
    const vat=decimal(product.vat_rate), retail=cartCents(product.retail_ttc);
    const revenue=vat!==null&&vat<=100&&retail!==null&&retail>0?Math.round(delivered*retail/(1+vat/100)):null;
    return {...step,cost,effective:Math.round(cost/delivered),revenue,margin:revenue===null?null:revenue-cost,discount:Math.round(10000*(1-step.unit/base))};
  });
}
export function cartLine(product:OfficineProduct, qty:number, additionalFree=0) {
  const levels=priceChoices(product), productQty=Number(qty);
  const valid=Number.isSafeInteger(productQty)&&productQty>=product.min_qty&&productQty<=maxQuantity&&(allowedBatch(product,productQty)===productQty||levels.some(x=>x.offerQuantity&&x.qty===productQty));
  const level=valid?levels.findLast(x=>product.exact||x.offerQuantity?x.qty===productQty:x.qty<=productQty):undefined;
  const error=!valid||!level;
  const next=levels.find(x=>x.qty>productQty);
  const base=cartCents(product.price_ht);
  const free=level?(level.qty===productQty?level.free:0)+additionalFree:0;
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
      unitPriceSavings:(level.unit-next.unit)*next.qty,
      extraFree:next.free-free,
      revenueDelta:revenue===null||next.revenue===null?null:next.revenue-revenue,
      currentEffective:Math.round(cost/(productQty+free)),nextEffective:next.effective,
    };
  }
  return {product,qty:productQty,error,unit:level?.unit??base,cost,revenue,free,margin,suggestion,levels};
}

// Show the published base, what is billed, and how gifts change the received-unit cost.
export function tierUnitPrices(product:OfficineProduct,tier:ReturnType<typeof priceChoices>[number]) {
  return {catalogue:cartCents(product.price_ht),billed:tier.unit,discount:tier.discount,
    effectiveWithGifts:tier.free>0?tier.effective:null};
}

// Compare the same number of delivered units at the applied line tariff.
export function giftPriceComparison(line:Pick<ReturnType<typeof cartLine>,"qty"|"free"|"cost"|"unit"|"error">) {
  if(line.error||line.free<=0||line.unit===null||line.unit<=0)return null;
  const delivered=line.qty+line.free;
  return {delivered,withoutGifts:delivered*line.unit,effective:Math.round(line.cost/delivered)};
}

export function previewImplantationGift(offer:ImplantationOffer|undefined,selection:CartQuantities,id:string) {
  if(!offer?.productIds.includes(id)||offer.productIds.some(other=>other!==id&&(selection[other]??0)<offer.unitsPerReference))return undefined;
  return {minimum:offer.unitsPerReference,free:offer.giftPerReference};
}

export function neighbourQuantity(product:OfficineProduct, qty:number, direction:-1|1) {
  const levels=priceChoices(product),first=levels[0];
  if(!first)return 0;
  if(!qty)return direction===1?first.qty:0;
  const explicit=direction===1?levels.find(x=>x.qty>qty)?.qty:levels.filter(x=>x.qty<qty).at(-1)?.qty;
  if(product.exact)return explicit??(direction<0?0:qty);
  if(direction===1){
    const following=allowedBatch(product,qty+1)??Infinity;
    const valid=Math.min(following,explicit??Infinity);
    return valid<=maxQuantity?valid:qty;
  }
  if(qty<=product.min_qty)return 0;
  const previous=product.min_qty+Math.floor((qty-1-product.min_qty)/product.qty_step)*product.qty_step;
  return Math.max(previous,explicit??0);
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

function evaluateImplantation(groupProducts:OfficineProduct[], initial:CartLine[], offer:ImplantationOffer, selection:CartQuantities) {
  const per=offer.unitsPerReference;
  const planned=offer.productIds.map(id=>({product:groupProducts.find(p=>p.id===id),id,qty:Math.max(selection[id]??0,per)}));
  if(!planned.length||planned.some(x=>!x.product||cartLine(x.product,x.qty).error))return null;
  const changes=planned.filter(x=>x.qty>(selection[x.id]??0)).map(x=>({id:x.id,qty:x.qty,delta:x.qty-(selection[x.id]??0)}));
  const achieved=!changes.length;
  const ids=new Set(offer.productIds);
  const updated=achieved?initial.map(x=>ids.has(x.product.id)?cartLine(x.product,x.qty,offer.giftPerReference):x):initial;
  const sum=(lines:CartLine[],field:"cost"|"revenue")=>lines.reduce((n,x)=>n+(x[field]??0),0);
  const potential=[...initial.filter(x=>!ids.has(x.product.id)),...planned.map(x=>cartLine(x.product!,x.qty,offer.giftPerReference))];
  const giftRevenue=planned.map(x=>{
    const paid=cartLine(x.product!,x.qty),withGift=cartLine(x.product!,x.qty,offer.giftPerReference);
    return paid.revenue===null||withGift.revenue===null?null:withGift.revenue-paid.revenue;
  });
  const giftMargin=giftRevenue.every(x=>x!==null)?giftRevenue.reduce((n,x)=>n+(x??0),0):null;
  const canCompare=[...initial,...potential].every(x=>!x.error&&x.revenue!==null);
  const currentBuy=sum(initial,"cost"), projectedBuy=sum(potential,"cost");
  const currentRevenue=sum(initial,"revenue"), projectedRevenue=sum(potential,"revenue");
  const marginDiff=canCompare?projectedRevenue-projectedBuy-currentRevenue+currentBuy:null;
  return {lines:updated,achieved,changes,gift:planned.length*offer.giftPerReference,
    missing:changes.reduce((n,x)=>n+x.delta,0),addedCost:projectedBuy-currentBuy,marginDiff,giftMargin,
    volumeMargin:marginDiff!==null&&giftMargin!==null?marginDiff-(achieved?0:giftMargin):null,
    currentMargin:canCompare?currentRevenue-currentBuy:null,projectedMargin:canCompare?projectedRevenue-projectedBuy:null};
}

export function guidedCart(products:OfficineProduct[], brands:OfficineBrand[], selection:CartQuantities, freight:FreightGroup[]=[],options:BasketOptions={}) {
  const groups=brands.flatMap(brand=>{
    const brandProducts=products.filter(p=>p.brand_slug===brand.slug);
    const raw=brandProducts.filter(p=>Number(selection[p.id])>0).map(p=>cartLine(p,Number(selection[p.id])));
    if(!raw.length)return [];
    const mode=brand.implantation?(options.reorderBrands?.includes(brand.slug)?"reassort":"implantation"):null;
    const implantation=mode==="implantation"&&brand.implantation?evaluateImplantation(brandProducts,raw,brand.implantation,selection):null;
    const lines=implantation?.lines??raw;
    const valid=lines.filter(x=>!x.error);
    const amount=valid.reduce((sum,x)=>sum+x.cost,0), paid=valid.reduce((sum,x)=>sum+x.qty,0);
    const unitsMin=mode==="implantation"?brand.implantation!.minimumPaid:mode==="reassort"?null:decimal(brand.terms?.minimum_order_units), valueMin=mode==="reassort"?null:cartCents(brand.terms?.minimum_order_ht);
    const unitsLeft=unitsMin===null?null:Math.max(0,unitsMin-paid), valueLeft=valueMin===null?null:Math.max(0,valueMin-amount);
    const invalid=lines.some(x=>x.error), allPriced=!invalid&&valid.every(x=>x.revenue!==null);
    const revenue=allPriced?valid.reduce((sum,x)=>sum+(x.revenue??0),0):null;
    const margin=revenue===null?null:revenue-amount;
    const suggestions=valid.flatMap(line=>line.suggestion?[{...line.suggestion,comparison:compareMargin(margin,revenue,line,line.suggestion)}]:[])
      .sort((a,b)=>Number(b.comparison!==null)-Number(a.comparison!==null)||a.addedCost-b.addedCost||(b.moreMargin??-1)-(a.moreMargin??-1));
    return [{brand,mode,implantation,lines,amount,paid,free:valid.reduce((sum,x)=>sum+x.free,0),invalid,revenue,margin,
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
    let threshold=cartCents(g.brand.terms?.free_shipping_from_ht);
    if(g.brand.vogFreight){
      const classes=g.lines.map(x=>x.product.freightClass);
      threshold=classes.includes("vog-special")||(classes.includes("vog-serum")&&classes.some(x=>x!=="vog-serum"))?null:
        classes.every(x=>x==="vog-serum")?19900:15000;
    }
    shipping.push({name:g.brand.name,brandSlugs:[g.brand.slug],labels:[g.brand.name],amount:g.amount,threshold,left:g.invalid||threshold===null?null:Math.max(0,threshold-g.amount),fee:cartCents(g.brand.terms?.shipping_fee_ht),valid:!g.invalid});
  }
  return {groups,shipping,amount:groups.reduce((sum,g)=>sum+g.amount,0),paid:groups.reduce((sum,g)=>sum+g.paid,0),free:groups.reduce((sum,g)=>sum+g.free,0),
    invalid:groups.some(g=>g.invalid),knownMinimumBlocked:groups.some(g=>(g.unitsLeft??0)>0||(g.valueLeft??0)>0),
    revenuesComplete:groups.length>0&&groups.every(g=>g.revenue!==null),revenue:groups.reduce((sum,g)=>sum+(g.revenue??0),0),
    references:groups.reduce((sum,g)=>sum+g.lines.length,0)};
}

export type CartBlocker =
  | {kind:"quantity";brandSlug:string;brandName:string;productId:string;productName:string;rule:string;editable:boolean}
  | {kind:"minimum";brandSlug:string;brandName:string;unitsLeft:number;valueLeft:number};

/** Describe the actual line constraint; extra offer quantities can sit outside the usual lot. */
export function quantityCorrection(product:OfficineProduct,levels=priceChoices(product)) {
  const first=levels[0];
  if(!first)return "Prix ou conditionnement non disponible. Retirez cette référence pour continuer.";
  if(product.exact){
    const choices=levels.map(level=>level.qty);
    return "Quantités prévues : "+choices.slice(0,5).join(", ")+(choices.length>5?"… (voir tous les paliers)":"")+" "+(choices.length===1&&choices[0]===1?"unité":"unités")+".";
  }
  if(product.qty_step===1&&first.qty===1)return "Choisissez entre 1 et 5 000 unités.";
  const minimum=first.qty+" "+(first.qty===1?"unité":"unités");
  const step=product.qty_step;
  const base=step===1?"Minimum "+minimum+".":first.qty===step
    ?"Par lots de "+step+" unités, minimum "+minimum+"."
    :"Minimum "+minimum+", puis par pas de "+step+".";
  return base+(levels.some(level=>level.offerQuantity&&allowedBatch(product,level.qty)!==level.qty)?" Autres quantités proposées dans les paliers.":"");
}

/** A shipping gap never blocks submission. Fix invalid lines before quoting a brand shortfall. */
export function cartCheckoutBlockers(cart:Pick<ReturnType<typeof guidedCart>,"groups">):CartBlocker[] {
  return cart.groups.flatMap<CartBlocker>(group=>{
    const brand={brandSlug:group.brand.slug,brandName:group.brand.name};
    if(group.invalid)return group.lines.filter(line=>line.error).map(line=>({
      kind:"quantity" as const,...brand,productId:line.product.id,productName:line.product.name,
      rule:quantityCorrection(line.product,line.levels),editable:line.levels.length>0,
    }));
    const unitsLeft=group.unitsLeft??0,valueLeft=group.valueLeft??0;
    return unitsLeft>0||valueLeft>0?[{kind:"minimum",...brand,unitsLeft,valueLeft}]:[];
  });
}
