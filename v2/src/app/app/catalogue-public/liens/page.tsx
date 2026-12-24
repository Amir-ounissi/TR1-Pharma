import {z} from "zod";
import Link from "next/link";
import {requireOwner} from "@/lib/auth";
import {LinkForm} from "./form";
import {revokeCatalogueLink} from "./actions";

export default async function CatalogueLinks({searchParams}:{searchParams:Promise<{demande?:string}>}){
 const {db}=await requireOwner();
 const request=z.uuid().safeParse((await searchParams).demande);
 const [pharmacies,links,source]=await Promise.all([
  db.from("pharmacies").select("id,name,city").order("name").limit(1000),
  db.from("pharmacy_catalogue_links")
   .select("id,pharmacy_id,expires_at,revoked_at,created_at,activated_at,invite_email,presentation_without_korean_terms")
   .order("created_at",{ascending:false}).limit(100),
  request.success?db.from("public_catalogue_leads")
   .select("id,pharmacy_name,city,email,matched_pharmacy_id,selection_items")
   .eq("id",request.data).not("interest_brand_id","is",null).maybeSingle():Promise.resolve({data:null,error:null}),
 ]);
 if(pharmacies.error||links.error||source.error)throw new Error("Impossible de charger les liens.");
 const ps=pharmacies.data??[];
 const lead=source.data?{
  id:source.data.id,name:source.data.pharmacy_name,city:source.data.city,email:source.data.email,
  pharmacyId:source.data.matched_pharmacy_id,items:Array.isArray(source.data.selection_items)?source.data.selection_items.length:0,
 }:null;
 const date=new Intl.DateTimeFormat("fr-FR",{timeZone:"Europe/Paris"});
 return <div className="mx-auto max-w-5xl space-y-6">
  <header>
   <Link href="/app/catalogue-public" className="text-sm font-semibold underline">Retour aux demandes</Link>
   <h1 className="mt-3 text-3xl font-bold">Liens privés des officines</h1>
   <p className="mt-2 text-sm leading-6 text-[#405566]">
    Créez un lien nominatif pour une pharmacie. La consultation sans compte est valable 30 jours, ou jusqu’à l’activation du compte. Vous pouvez révoquer le lien à tout moment.
   </p>
  </header>
  <section className="rounded-xl border bg-white p-5">
   <h2 className="mb-4 text-xl font-bold">Nouveau lien privé</h2>
   <LinkForm key={lead?.id??"new"} pharmacies={ps} lead={lead}/>
  </section>
  <section className="space-y-3">
   <h2 className="text-xl font-bold">Liens générés</h2>
   {!links.data?.length&&<p className="rounded-xl border bg-white p-5 text-sm">Aucun lien créé.</p>}
   {(links.data??[]).map(l=>{
    const expiry=new Date(l.expires_at);
    const unlimited=l.expires_at==="infinity";
    const active=!l.revoked_at&&(!!l.activated_at||unlimited||expiry>new Date());
    const status=l.revoked_at?"Révoqué":l.activated_at?"Compte activé · connexion requise":active?"Actif":"Expiré";
    const office=ps.find(p=>p.id===l.pharmacy_id);
    return <article key={l.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-white p-4">
     <div className="min-w-0 break-words">
      <p className="font-bold">{office?.name??"Officine"}{office?.city&&" · "+office.city}</p>
      {l.invite_email&&<p className="text-sm">{l.invite_email}</p>}
      <p className="mt-1 text-xs leading-5 text-[#405566]">
       {l.presentation_without_korean_terms?"Présentation restreinte":"Invitation pro"} · {status}
       {!l.activated_at&&!l.revoked_at&&Number.isFinite(expiry.getTime())&&" · échéance le "+date.format(expiry)}
      </p>
     </div>
     {active&&<form action={revokeCatalogueLink}>
      <input type="hidden" name="id" value={l.id}/>
      <button className="rounded-lg border px-3 py-2 text-xs font-bold">Révoquer le lien</button>
     </form>}
    </article>;
   })}
  </section>
 </div>;
}
