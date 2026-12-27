import {requireOwner} from "@/lib/auth";
import type {SalesLink,SalesOrder} from "@/lib/catalogue/sales-order";
import {Access,Decision} from "./access";

export const dynamic="force-dynamic";
export const metadata={title:"Bons de commande et accès commerciaux | TR1 PHARMA",robots:{index:false,follow:false}};

type Desk={
  links:SalesLink[];
  orders:SalesOrder[];
  brands:{name:string;slug:string}[];
  pharmacies:{id:string;name:string;city:string|null}[];
};
const euros=(cents:number)=>new Intl.NumberFormat("fr-FR",{style:"currency",currency:"EUR"}).format(cents/100);
const date=new Intl.DateTimeFormat("fr-FR",{dateStyle:"medium",timeStyle:"short",timeZone:"Europe/Paris"});
const muted="text-sm leading-5 text-[#526474]";

function Receipt({order}:{order:SalesOrder}){
  const {pharmacy:p,snapshot:s}=order;
  return <article className="min-w-0 space-y-3 rounded-xl border border-[#dce4df] bg-white p-4 sm:p-5">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="mb-1 text-xs font-semibold tracking-wide text-[#526474]">TR1-{order.id.slice(0,8).toUpperCase()} · {date.format(new Date(order.created_at))}</p>
        <h3 className="break-words text-lg font-bold">{p.name} · {p.city}</h3>
        <p className={muted+" break-words"}>Saisi par {order.agent} · {p.existing?"Officine existante":"Saisie manuelle"}</p>
      </div>
      <div>
        <p className="text-xl font-bold tabular-nums">{euros(s.purchaseHtCents)} HT</p>
        <p className={muted}>Hors port · {s.paid} unités{s.free>0?" + "+s.free+" offertes":""}</p>
      </div>
    </div>
    <p className="text-sm font-semibold text-[#254237]">{s.brands.map(b=>b.name).join(" · ")}</p>
    <details className="border-y border-[#e4e9e7] py-3">
      <summary className="cursor-pointer text-sm font-bold">Voir le détail du bon</summary>
      <div className="mt-4 space-y-4">
        {p.email&&<p className="break-all text-sm">{p.email}</p>}
        {p.note&&<p className="whitespace-pre-wrap break-words rounded-lg bg-[#f6f7f6] p-3 text-sm">{p.note}</p>}
        {s.brands.map(b=><div key={b.slug}>
          <div className="flex flex-wrap justify-between gap-2 text-sm font-bold">
            <span>{b.name}{b.mode==="implantation"?" · Implantation":b.mode==="reassort"?" · Réassort":""}</span><span>{euros(b.purchaseHtCents)} HT</span>
          </div>
          <ul className="mt-1 divide-y">
            {b.items.map(i=><li key={i.id} className="flex flex-wrap justify-between gap-2 py-2 text-sm">
              <div className="min-w-0 basis-60 grow break-words">
                <p>{i.name}</p>
                <p className={muted}>{i.ean&&i.ean+" · "}{i.paid} × {euros(i.unitHtCents)} HT{i.free>0?" + "+i.free+" UG":""}</p>
              </div>
              <span className="tabular-nums">{euros(i.amountHtCents)} HT</span>
            </li>)}
          </ul>
        </div>)}
        {s.shipping.map((f,i)=><p key={i} className={muted}>{f.name} · {f.leftHtCents===0?"Franco atteint":f.feeHtCents!==null?"Port de "+euros(f.feeHtCents)+" HT":f.leftHtCents===null?"Port à confirmer":euros(f.leftHtCents)+" HT avant franco"}</p>)}
      </div>
    </details>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <a href={"/app/commerciaux/bon/"+order.id} rel="noopener noreferrer" target="_blank" className="inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4">Ouvrir le bon imprimable</a>
      {order.status==="pending"?<Decision id={order.id}/>:<span className={"rounded-lg px-3 py-2 text-sm font-semibold "+(order.status==="approved"?"bg-[#edf5f0] text-[#254237]":"bg-red-50 text-red-800")}>{order.status==="approved"?"Validé en interne":"Refusé"}</span>}
    </div>
  </article>;
}

export default async function SalesDesk(){
  const {db}=await requireOwner();
  const {data,error}=await db.rpc("sales_desk");
  if(error||!data)return <p role="alert" className="rounded-xl border bg-white p-5">Les bons et les accès sont momentanément indisponibles. <a href="/app/commerciaux" className="underline">Réessayer</a></p>;
  const {links,orders,brands,pharmacies}=data as Desk;
  const pending=orders.filter(o=>o.status==="pending");
  const processed=orders.filter(o=>o.status!=="pending");
  return <div className="min-w-0 space-y-7 text-[#142941]">
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div className="max-w-xl">
        <p className="text-xs font-bold uppercase tracking-widest text-[#9b5d2e]">TR1 PHARMA · Équipe commerciale</p>
        <h1 className="my-2 text-3xl font-bold tracking-tight">Bons de commande</h1>
        <p className={muted}>Vérifiez les tarifs et les quantités avant validation. Vous gardez la main sur l’envoi au laboratoire.</p>
      </div>
      <a href="#acces" className="inline-flex min-h-11 items-center rounded-lg border border-[#254237] bg-white px-4 py-2 text-sm font-bold text-[#254237]">Gérer les accès</a>
    </header>
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">En attente · {pending.length}</h2>
        <a href="/app/commerciaux" className="inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4">Actualiser</a>
      </div>
      {!pending.length&&<p className={muted+" rounded-xl border bg-white p-5"}>Aucun bon en attente. Les commandes soumises depuis les liens commerciaux s’afficheront ici.</p>}
      {pending.map(o=><Receipt key={o.id} order={o}/>)}
    </section>
    {!!processed.length&&<details>
      <summary className="cursor-pointer font-bold">Bons traités · {processed.length}</summary>
      <div className="mt-3 space-y-3">{processed.map(o=><Receipt key={o.id} order={o}/>)}</div>
    </details>}
    <Access links={links} brands={brands} pharmacies={pharmacies}/>
  </div>;
}
