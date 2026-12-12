import type {RestrictedRequestSnapshot} from "@/lib/catalogue/restricted-request";

export type RestrictedRequestRow={
  id:string;pharmacy_name:string;city:string|null;contact_name:string;contact_email:string;
  matches_invitation_email:boolean;note:string;quote_snapshot:RestrictedRequestSnapshot;created_at:string;
};
const ht=(cents:number)=>new Intl.NumberFormat("fr-FR",{style:"currency",currency:"EUR"}).format(cents/100)+" HT";
const date=new Intl.DateTimeFormat("fr-FR",{dateStyle:"medium",timeStyle:"short",timeZone:"Europe/Paris"});

export function RestrictedRequests({rows,unavailable}:{rows:RestrictedRequestRow[];unavailable:boolean}){
  return <section id="demandes-privees" className="scroll-mt-24 space-y-3 rounded-xl border border-[#dce5e9] bg-white p-5">
    <h2 className="text-xl font-bold">Demandes du catalogue privé</h2>
    <p className="text-sm text-[#526576]">Demandes de devis à vérifier. Aucun paiement, aucune commande ni transmission aux fournisseurs.</p>
    {unavailable?<p role="alert" className="text-sm text-red-800">Demandes privées momentanément indisponibles.</p>:
      rows.length===0?<p className="text-sm text-[#526576]">Aucune demande privée reçue.</p>:
      rows.map(row=>{
        const s=row.quote_snapshot;
        return <details key={row.id} className="rounded-lg border border-[#dce5e9] p-4">
          <summary className="cursor-pointer rounded text-sm marker:text-[#254237]">
            <strong>{row.pharmacy_name}</strong>{row.city?" · "+row.city:""} · {ht(s.purchaseHtCents)} hors port · {s.brands.length} marque(s)
            <span className="ml-2 whitespace-nowrap text-xs text-[#526576]">{date.format(new Date(row.created_at))}</span>
          </summary>
          <div className="mt-4 space-y-3 break-words text-sm">
            <p><strong>Référence {row.id.replaceAll("-","").slice(0,12).toUpperCase()}</strong> · {row.contact_name} · <a className="underline" href={"mailto:"+row.contact_email}>{row.contact_email}</a></p>
            <p className="text-xs text-[#526576]">{row.matches_invitation_email?"L’adresse saisie correspond à celle du lien.":"L’adresse saisie diffère de celle du lien ; coordonnées à vérifier."}</p>
            {row.note&&<p className="whitespace-pre-wrap">{row.note}</p>}
            {s.brands.map(b=><div key={b.slug} className="rounded-lg bg-[#f7f9f9] p-3">
              <h3 className="font-bold">{b.name} · {ht(b.purchaseHtCents)}{b.mode?" · "+b.mode:""}</h3>
              <ul className="mt-1 list-disc space-y-1 ps-4 text-xs">{b.items.map(l=><li key={l.id}>{l.paid} × {l.name}{l.free?" + "+l.free+" offerte(s)":""}{l.ean?" · EAN "+l.ean:""} · {ht(l.unitHtCents)} / unité · {ht(l.amountHtCents)} la ligne</li>)}</ul>
            </div>)}
            {s.shipping.length>0&&<ul className="text-xs text-[#526576]">{s.shipping.map(x=><li key={x.name}>{x.name} : {x.leftHtCents===0?"livraison offerte":x.feeHtCents!==null?"port "+ht(x.feeHtCents):"port à confirmer"}{x.thresholdHtCents!==null?" · franco "+ht(x.thresholdHtCents):""}</li>)}</ul>}
          </div>
        </details>;
      })}
  </section>;
}
