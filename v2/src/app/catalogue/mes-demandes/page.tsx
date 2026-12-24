import {statusLabel,dateLabel} from "@/lib/support-labels";
import Link from "next/link";
import { requirePharmacy } from "@/lib/auth";
export default async function MyRequests({ searchParams }: { searchParams: Promise<{ envoye?:string }> }) {
  const { db, user } = await requirePharmacy();
  const { envoye } = await searchParams;
  const memberships = await db.from("pharmacy_memberships")
    .select("pharmacy_id").eq("user_id", user.id).eq("active", true);
  if (memberships.error) throw new Error("Accès pharmacie indisponible.");
  const ids=(memberships.data??[]).map(x=>x.pharmacy_id);
  const { data, error } = ids.length ? await db.from("order_requests")
    .select("id,created_at,total_ht,status,brand_id").in("pharmacy_id",ids)
    .order("created_at",{ascending:false}).limit(50) : {data:[],error:null};
  const requests=ids.length?await db.from("pharmacy_support_requests").select("id,subject,brand_label,body,created_at,status")
    .in("pharmacy_id",ids).or("subject.like.Devis catalogue · *,subject.like.Commande catalogue · *")
    .order("created_at",{ascending:false}).limit(50):{data:[],error:null};
  if(requests.error)throw new Error("Impossible de charger les demandes du catalogue.");
  const linked=await db.rpc("pharmacy_link_order_history");
  if(error||linked.error)throw new Error("Impossible de charger les demandes.");
  const all=[...(data??[]).map(x=>({...x,brand_name:null as string|null})),...(linked.data??[]) as {id:string;brand_name:string;created_at:string;total_ht:number;status:string}[]].sort((a,b)=>b.created_at.localeCompare(a.created_at));
  return <div className="space-y-6">
    <Link href="/catalogue" className="text-sm font-semibold underline">← Retour au catalogue</Link>
    <h1 className="text-3xl font-bold">Mes demandes</h1><p className="text-sm text-[#69717d]">TR1 vérifie vos demandes de commande et vous confirme les tarifs et les disponibilités avant validation. Pour une question ou un rendez-vous, contactez <Link href="/catalogue/contact" className="font-bold underline">votre interlocuteur TR1</Link>.</p>
    {envoye==="1"?<p role="status" className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm font-bold text-green-800">Demande enregistrée. Elle doit encore être confirmée.</p>:null}
    <section className="space-y-3">
      <h2 className="text-xl font-bold">Demandes de commande et de devis</h2>
      {requests.data?.length?requests.data.map(q=><details id={q.id} key={q.id} className="scroll-mt-24 rounded-xl border bg-white p-5 target:border-[#146049]">
       <summary className="cursor-pointer font-bold">{q.subject} · {statusLabel(q.status)}<span className="mt-1 block text-xs font-normal">{dateLabel(q.created_at)} · {q.brand_label}</span></summary>
       <p className="my-4 whitespace-pre-line text-sm leading-6">{q.body}</p>
       <Link className="text-sm font-bold underline" href={"/catalogue/contact#"+q.id}>Suivre la réponse de TR1</Link>
      </details>):<p className="text-sm">Aucune demande envoyée depuis ce catalogue.</p>}
    </section>
    <h2 className="text-xl font-bold">Historique des commandes</h2>
    <section className="rounded-xl border bg-white">
      {all.length ? all.map(x=><div key={x.id} className="flex justify-between gap-3 border-b p-5">
        <div><strong>{x.brand_name?x.brand_name+" · ":""}Demande {x.id.slice(0,8)}</strong><p className="mt-1 text-xs text-[#69717d]">{new Date(x.created_at).toLocaleDateString("fr-FR")}</p></div>
        <div className="text-right"><strong>{Number(x.total_ht).toFixed(2)} € HT</strong><p className="text-sm text-[#69717d]">{({received:"Reçue",verifying:"À vérifier",forwarded:"Transmise au laboratoire",confirmed:"Confirmée",closed:"Clôturée",declined:"Refusée"} as Record<string,string>)[x.status]??x.status}</p></div>
      </div>):<p className="p-6 text-sm text-[#69717d]">Aucune demande enregistrée.</p>}
    </section>
  </div>;
}
