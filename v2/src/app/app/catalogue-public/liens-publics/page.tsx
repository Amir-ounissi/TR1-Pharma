import Link from "next/link";
import {requireOwner} from "@/lib/auth";
import {makePublicCatalogueShareUrl} from "@/lib/public-catalogue-links";
import {stopPublicShareAttribution} from "./actions";
import {PublicShareCopy,PublicShareForm} from "./form";

export default async function PublicCatalogueShareLinksPage() {
 const {db}=await requireOwner();
 const [pharmacies,links]=await Promise.all([
  db.from("pharmacies").select("id,name,city").order("name").limit(900),
  db.from("public_catalogue_share_links").select("id,code,label,created_at,revoked_at").order("created_at",{ascending:false}).limit(150),
 ]);
 if(pharmacies.error||links.error)throw new Error("Impossible de charger les liens publics.");
 const rows=links.data??[];
 return <div className="mx-auto max-w-5xl space-y-6 pb-12 text-[#20372e]">
  <header>
   <Link href="/app/catalogue-public" className="text-sm font-bold underline underline-offset-4">← Retour aux demandes</Link>
   <p className="mt-4 text-xs font-bold uppercase tracking-widest text-[#7b523c]">Catalogue public · Prospection</p>
   <h1 className="mt-2 text-3xl font-extrabold">Liens publics de présentation</h1>
   <p className="mt-3 max-w-2xl text-sm leading-6 text-[#43574f]">La vitrine s’ouvre sans inscription. Le lien ne contient aucun nom ni tarif d’achat. Si un pharmacien dépose une demande depuis ce parcours, l’officine ciblée ou le relais qui a partagé le lien apparaît comme source dans ton cockpit.</p>
   <div className="mt-4 flex flex-wrap gap-2"><Link href="/app/catalogue-public/liens" className="inline-flex min-h-11 items-center rounded-lg border px-3 text-sm font-bold">Pour les tarifs : générer un lien privé</Link></div>
  </header>
  <section className="rounded-2xl border border-[#dbe2d5] bg-white p-5 sm:p-6">
   <h2 className="text-xl font-bold">Créer ou retrouver un lien</h2>
   <p className="mt-2 text-sm text-[#52675a]">Une officine a un seul lien public actif. Tu peux aussi créer un lien pour un prospect, un animateur ou un autre relais, sans ouvrir de compte.</p>
   <PublicShareForm pharmacies={pharmacies.data??[]}/>
  </section>
  <section className="space-y-3">
   <h2 className="text-xl font-bold">Liens créés</h2>
   {!rows.length&&<p className="rounded-xl border bg-white p-5 text-sm text-[#52675a]">Aucun lien public pour le moment.</p>}
   {rows.map(l=><article key={l.id} className="rounded-xl border border-[#dbe2d5] bg-white p-4">
    <div className="flex flex-wrap items-start justify-between gap-3">
     <div><h3 className="font-bold">{l.label}</h3><p className="mt-1 text-xs text-[#52675a]">{l.revoked_at?"Rattachement désactivé":"Actif"} · Créé le {new Date(l.created_at).toLocaleDateString("fr-FR",{timeZone:"Europe/Paris"})}</p></div>
     {!l.revoked_at&&<form action={stopPublicShareAttribution}><input type="hidden" name="id" value={l.id}/><button type="submit" className="min-h-11 rounded-lg border px-3 text-xs font-bold text-[#7b523c]">Désactiver le rattachement</button></form>}
    </div>
    {!l.revoked_at&&<div className="mt-3"><PublicShareCopy url={makePublicCatalogueShareUrl(l.code)}/></div>}
   </article>)}
   <p className="text-xs leading-5 text-[#52675a]">Désactiver un lien retire son rattachement aux demandes futures. La vitrine générale reste publique.</p>
  </section>
 </div>;
}
