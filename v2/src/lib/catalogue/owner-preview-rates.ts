// Common officine rate preview. No pharmacy id or individual rate enters this calculation.
type Base={id:string;brand_id:string;price_ht:number;min_qty:number;qty_step:number;vat_rate:number};
type Tier={product_id:string;min_qty:number;price_ht:number};
type Offer={product_id:string;paid_quantity:number;purchase_unit_ht:number};
export function ownerPreviewRate(p:Base,tiers:Tier[],offers:Offer[]){
 const common=tiers.filter(t=>t.product_id===p.id).sort((a,b)=>b.min_qty-a.min_qty);
 const trade=offers.filter(t=>t.product_id===p.id).sort((a,b)=>b.paid_quantity-a.paid_quantity);
 // Same precedence as private.catalogue_link_price(NULL, product, quantity).
 const price=(n:number)=>common.find(t=>t.min_qty<=n)?.price_ht??trade.find(t=>t.paid_quantity<=n)?.purchase_unit_ht??p.price_ht;
 const levels=[...new Set([...common.map(t=>t.min_qty),...trade.map(t=>t.paid_quantity)])].filter(n=>n>p.min_qty).sort((a,b)=>a-b);
 return {id:p.id,brand_id:p.brand_id,price_ht:price(p.min_qty),min_qty:p.min_qty,qty_step:p.qty_step,vat_rate:p.vat_rate,
  tiers:levels.map(n=>({min_qty:n,price_ht:price(n)}))};
}
