import type {guidedCart} from "./officine-cart";

type Cart = ReturnType<typeof guidedCart>;
export type RestrictedRequestState = {code?:string;error?:string;review?:string};
export type RestrictedRequestAction = (previous:RestrictedRequestState,form:FormData)=>Promise<RestrictedRequestState>;

const money = (cents:number) => new Intl.NumberFormat("fr-FR",{style:"currency",currency:"EUR"}).format(cents/100);

export function restrictedRequestSnapshot(cart:Cart){
  return {
    purchaseHtCents:cart.amount,
    paid:cart.paid,free:cart.free,
    brands:cart.groups.map(g=>({
      slug:g.brand.slug,name:g.brand.name,mode:g.mode,purchaseHtCents:g.amount,
      items:g.lines.map(l=>({id:l.product.id,ean:l.product.ean??null,name:l.product.name,paid:l.qty,free:l.free,unitHtCents:l.unit!,amountHtCents:l.cost})),
    })),
    shipping:cart.shipping.map(s=>({name:s.name,brands:s.labels,amountHtCents:s.amount,thresholdHtCents:s.threshold,
      leftHtCents:s.left,feeHtCents:s.left===0?0:s.valid&&s.left!==null?s.fee:null})),
  };
}

export type RestrictedRequestSnapshot=ReturnType<typeof restrictedRequestSnapshot>;

export function restrictedRequestText(s:RestrictedRequestSnapshot){
  return ["Sélection officine (demande de devis, sans engagement)",
    ...s.brands.flatMap(b=>["",b.name+(b.mode==="implantation"?" · implantation":b.mode==="reassort"?" · réassort":""),
      ...b.items.map(l=>l.paid+" × "+l.name+(l.ean?" · EAN "+l.ean:"")+(l.free?" + "+l.free+" unité(s) offerte(s)":"")
        +" · "+money(l.unitHtCents)+" HT / unité · "+money(l.amountHtCents)+" HT"),
      "Sous-total "+b.name+" : "+money(b.purchaseHtCents)+" HT"]),
    "", "Total achats hors port : "+money(s.purchaseHtCents)+" HT",
    ...s.shipping.map(x=>"Livraison "+x.name+" : "+(x.leftHtCents===0?"offerte":
      x.feeHtCents!==null?money(x.feeHtCents)+" HT":x.leftHtCents===null?"seuil et port à confirmer":
        money(x.leftHtCents)+" HT avant le franco ; port à confirmer")),
    "", "Prix, disponibilité et conditions à confirmer auprès de TR1 PHARMA. Aucun paiement ni commande ferme.",
  ].join("\n");
}
