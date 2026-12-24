import {cartCents,cartLine,guidedCart,type CartQuantities,type FreightGroup,type OfficineBrand,type OfficineProduct} from "./officine-cart";
import {maskRemainder,maskSteps} from "./implantation";
export type Item={
 id:string;slug:string;brand:string;name:string;format:string;ean:string|null;sku:string|null;vogSlug?:string;
 photo:string|null;category:string|null;description?:string|null;details?:string|null;retail?:number|null;date?:string;
 canQuote:boolean;canOrder?:boolean;poolMask?:boolean;price:OfficineProduct|null;listHt?:number|null;min:number;step:number;
};
export type Range=OfficineBrand&{installed:boolean;canOrder?:boolean;conditions?:string};
export type Inventory={items:Item[];brands:Range[];freight:FreightGroup[]};
export type RequestKind="quote"|"order";
export const euros=(n:number)=>new Intl.NumberFormat("fr-FR",{style:"currency",currency:"EUR"}).format(n/100);
export function validQty(item:Item,qty:number){
 return item.canQuote&&Number.isSafeInteger(qty)&&qty>=item.min&&qty<=5000&&
   (item.price?!cartLine(item.price,qty).error:(qty-item.min)%item.step===0);
}
// Pool only the four single sachets selected by the supplier. A private
// tariff must exist and agree across lines before it can change a total.
function maskPricing(entries:Item[],selection:CartQuantities){
 const masks=entries.filter(i=>i.poolMask);
 const units=masks.reduce((sum,i)=>sum+selection[i.id],0);
 const steps=maskSteps;
 const step=steps.findLast(n=>n<=units),next=steps.find(n=>n>units);
 const prices=masks.map(i=>{
  if(!i.price||!step||i.min!==1||i.step!==1)return null;
  const tier=i.price.tiers.find(t=>t.min_qty===step&&!t.offerQuantity&&!t.free_qty);
  const cents=cartCents(tier?.price_ht);
  const line=cartLine(i.price,selection[i.id]);
  return cents&&line.unit!==null&&!line.error&&!line.free&&line.unit>=cents?cents:null;
 });
 const cents=prices.length&&prices.every(p=>p===prices[0])?prices[0]:null;
 const missing=maskRemainder(units);
 const message=missing?"Biodance · Ajoutez "+missing+" masque"+(missing>1?"s":"")+" pour atteindre un multiple de 4.":units?units+" masque"+(units>1?"s":"")+" Biodance au total. "+
   (step?"Palier de "+step+" atteint. "+(cents?"Tarif cumulé appliqué.":"TR1 vérifiera le tarif cumulé. Le montant affiché reste indicatif."):
    "Encore "+(next!-units)+" pour atteindre le premier palier. Prix à confirmer en dessous de 12 masques."):null;
 return {message,pending:units>0&&(!cents||missing>0),cents,missing};
}
export function summary(data:Inventory,selection:CartQuantities){
 const entries=data.items.filter(i=>Object.hasOwn(selection,i.id));
 const invalid=entries.length!==Object.keys(selection).length||entries.some(i=>!validQty(i,selection[i.id]));
 const priced=entries.flatMap(i=>i.price?[i.price]:[]);
 const mask=maskPricing(entries,selection);
 const products=data.items.flatMap(i=>i.price?[i.poolMask&&mask.cents?
  {...i.price,price_ht:mask.cents/100,tiers:[]}:i.price]:[]);
 const cart=guidedCart(products,data.brands,selection,data.freight,
   {reorderBrands:data.brands.filter(b=>b.installed).map(b=>b.slug)});
 const prices=new Map(cart.groups.flatMap(g=>g.lines.map(l=>[l.product.id,l] as const)));
 const lines=entries.map(i=>({item:i,qty:selection[i.id],bill:prices.get(i.id)}));
 const pending=entries.length-priced.length;
 const selected=data.brands.filter(b=>entries.some(i=>i.slug===b.slug));
 const quoteOnly=selected.filter(b=>!b.canOrder||entries.some(i=>i.slug===b.slug&&!i.canOrder)).map(b=>b.name);
 const orderAllowed=!mask.missing&&entries.length>0&&entries.every(i=>i.canOrder&&i.canQuote&&selected.some(b=>b.slug===i.slug&&b.canOrder));
 // Shipping on a partial group can be misleading, e.g. two Althesia brands
 // where the second has no tariff yet. Do not promise free shipping.
 const missing=new Set(lines.filter(l=>!l.bill).map(l=>l.item.slug));
 if(mask.pending)missing.add("biodance");
 for(const shipping of cart.shipping){
  if(shipping.brandSlugs.some(slug=>missing.has(slug))||
   data.freight.some(group=>group.name===shipping.name&&group.brands.some(slug=>missing.has(slug)))){
   shipping.left=null;shipping.fee=null;shipping.threshold=null;
  }
 }
 const review=JSON.stringify({
  brands:selected.map(b=>[b.slug,b.installed,b.canOrder,b.conditions]),
  lines:lines.map(({item,qty,bill})=>[item.id,item.name,item.ean,item.sku,qty,bill?.unit,bill?.free,item.listHt]),
  shipping:cart.shipping,mask:mask.message
 });
 return {lines,cart,pending,review,quoteOnly,orderAllowed,missingMasks:mask.missing,maskMessage:mask.message,invalid:invalid||cart.invalid||cart.references!==priced.length};
}
export function requestBody(data:Inventory,order:ReturnType<typeof summary>,note:string,kind:RequestKind="quote"){
 const header=(kind==="order"?"Demande de commande à confirmer · prix et disponibilités à valider avec l’officine":"Demande de devis sans engagement")+" · "+order.lines.length+" référence(s)";
 const totals=[order.maskMessage,order.lines.length>order.pending?"Sous-total chiffré hors port "+euros(order.cart.amount)+" HT":"",
  order.pending?order.pending+" référence(s) à chiffrer":"",...order.cart.shipping.map(s=>s.name+" · "+(s.left===0?"franco atteint":s.left==null?"port à confirmer":euros(s.left)+" HT avant franco")),note?"Note de l’officine · "+note:""].filter(Boolean);
 function render(short:boolean){
  return [header,...data.brands.flatMap(b=>{
   const rows=order.lines.filter(l=>l.item.slug===b.slug);
   if(!rows.length)return [];
   return [b.name+" · "+(b.installed?"Réassort":b.vogFreight?"Fournitures":"Implantation"),...rows.map(({item:i,bill,qty})=>{
     const id=(i.slug==="vog-protect"?i.sku:i.ean)||i.sku||i.id;
     return qty+" × "+(short?id:i.name+" ("+id+")")+(bill?" · "+euros(bill.unit!)+" HT/u"+(bill.free?" + "+bill.free+" UG":""):" · à chiffrer");
   })];
  }),...totals].join("\n");
 }
 const full=render(false);
 return full.length<=4000?full:render(true);
}
