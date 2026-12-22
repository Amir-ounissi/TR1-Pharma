import {cartLine,guidedCart,type CartQuantities,type FreightGroup,type OfficineBrand,type OfficineProduct} from "./officine-cart";
export type Item={
 id:string;slug:string;brand:string;name:string;format:string;ean:string|null;sku:string|null;vogSlug?:string;
 photo:string|null;category:string|null;description?:string|null;details?:string|null;retail?:number|null;date?:string;
 canQuote:boolean;price:OfficineProduct|null;listHt?:number|null;min:number;step:number;
};
export type Range=OfficineBrand&{installed:boolean};
export type Inventory={items:Item[];brands:Range[];freight:FreightGroup[]};
export const euros=(n:number)=>new Intl.NumberFormat("fr-FR",{style:"currency",currency:"EUR"}).format(n/100);
export function validQty(item:Item,qty:number){
 return item.canQuote&&Number.isSafeInteger(qty)&&qty>=item.min&&qty<=5000&&
   (item.price?!cartLine(item.price,qty).error:(qty-item.min)%item.step===0);
}
export function summary(data:Inventory,selection:CartQuantities){
 const entries=data.items.filter(i=>Object.hasOwn(selection,i.id));
 const invalid=entries.length!==Object.keys(selection).length||entries.some(i=>!validQty(i,selection[i.id]));
 const priced=entries.flatMap(i=>i.price?[i.price]:[]);
 const cart=guidedCart(data.items.flatMap(i=>i.price?[i.price]:[]),data.brands,selection,data.freight,
   {reorderBrands:data.brands.filter(b=>b.installed).map(b=>b.slug)});
 const prices=new Map(cart.groups.flatMap(g=>g.lines.map(l=>[l.product.id,l] as const)));
 const lines=entries.map(i=>({item:i,qty:selection[i.id],bill:prices.get(i.id)}));
 const pending=entries.length-priced.length;
 const review=JSON.stringify({lines:lines.map(({item,qty,bill})=>[item.id,item.name,qty,bill?.unit,bill?.free,data.brands.find(b=>b.slug===item.slug)?.installed]),shipping:cart.shipping});
 return {lines,cart,pending,review,invalid:invalid||cart.invalid||cart.references!==priced.length};
}
export function requestBody(data:Inventory,order:ReturnType<typeof summary>,note:string){
 const header="Demande de devis sans engagement · "+order.lines.length+" référence(s)";
 const totals=[order.lines.length>order.pending?"Sous-total chiffré hors port "+euros(order.cart.amount)+" HT":"",
  order.pending?order.pending+" référence(s) à chiffrer":"",...order.cart.shipping.map(s=>s.name+" · "+(s.left===0?"franco atteint":s.left==null?"port à confirmer":euros(s.left)+" HT avant franco")),note].filter(Boolean);
 function render(short:boolean){
  return [header,...data.brands.flatMap(b=>{
   const rows=order.lines.filter(l=>l.item.slug===b.slug);
   if(!rows.length)return [];
   return [b.name+" · "+(b.installed?"Réassort":b.vogFreight?"Fournitures":"Implantation"),...rows.map(({item:i,bill,qty})=>{
     const id=(i.slug==="vog-protect"?i.sku:i.ean)||i.sku||i.id;
     return qty+" × "+(short?id:i.name+" ("+id+")")+(bill?" · "+euros(bill.unit!)+" HT/u"+(bill.free?" + "+bill.free+" UG":""):" · devis");
   })];
  }),...totals].join("\n");
 }
 const full=render(false);
 return full.length<=4000?full:render(true);
}
