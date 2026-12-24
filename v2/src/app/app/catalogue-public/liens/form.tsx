"use client";
import {useActionState,useState} from "react";
import {publicCatalogueUrl} from "@/lib/public-catalogue-links";
import {generateCatalogueLink,type LinkState} from "./actions";

type Pharmacy={id:string;name:string;city:string|null};
type LeadSeed={id:string;name:string;city:string|null;email:string;pharmacyId:string|null;items:number};
const empty:LinkState={};
const field="min-h-11 w-full min-w-0 rounded-lg border bg-white px-3 py-2 text-sm font-normal";
const primary="min-h-11 rounded-lg bg-[#142941] px-4 py-3 text-sm font-bold text-white disabled:opacity-50";

function ReadyLink({url,result}:{url:string;result:LinkState}){
 const [copy,setCopy]=useState<"ready"|"done"|"manual">("ready");
 return <section aria-label="Lien généré" className="space-y-3 rounded-xl border border-[#c8dfd3] bg-[#f3f8f7] p-4">
  <div role="status" className="break-words">
   <h3 className="font-bold">Lien créé pour {result.pharmacy}</h3>
   <p className="text-sm font-semibold">{result.recipient}</p>
   <p className="mt-1 text-xs text-[#405566]">
    {result.presentationOnly?"Présentation sans tarifs K-beauty":"Invitation aux tarifs professionnels"}
    {result.expiresAt&&" · Consultation sans compte jusqu’au "+new Date(result.expiresAt).toLocaleDateString("fr-FR",{timeZone:"Europe/Paris"})}
   </p>
  </div>
  <input aria-label="Lien privé à copier" readOnly value={url} onFocus={e=>e.currentTarget.select()}
   className="w-full rounded-lg border bg-white p-3 font-mono text-xs"/>
  <div className="flex flex-wrap gap-2">
   <button type="button" className={primary} onClick={async()=>{
    try{await navigator.clipboard.writeText(url);setCopy("done")}catch{setCopy("manual")}
   }}>{copy==="done"?"Lien copié":"Copier le lien"}</button>
   <a href={url} target="_blank" rel="noopener noreferrer" className="rounded-lg border bg-white px-4 py-3 text-sm font-bold">Ouvrir</a>
  </div>
  {copy==="manual"&&<p role="alert" className="text-sm">Sélectionnez le lien ci-dessus et copiez-le manuellement.</p>}
  <p className="text-xs leading-5 text-[#405566]">Copiez ce lien avant de modifier le formulaire ou de quitter la page. Il ne sera plus affiché. Aucun e-mail n’a été envoyé.</p>
 </section>;
}

export function LinkForm({pharmacies,lead}:{pharmacies:Pharmacy[];lead:LeadSeed|null}){
 const [state,action,pending]=useActionState(generateCatalogueLink,empty);
 const [dismissed,setDismissed]=useState<LinkState|null>(null);
 const [chosen,setChosen]=useState(lead?.pharmacyId??pharmacies.find(p=>p.name===lead?.name&&p.city===lead?.city)?.id??"");
 const [name,setName]=useState(lead?.name??"");
 const [city,setCity]=useState(lead?.city??"");
 const [email,setEmail]=useState(lead?.email??"");
 const [presentationOnly,setPresentationOnly]=useState(false);
 const show=!pending&&state!==dismissed;
 const url=show&&state.path&&state.presentationOnly===presentationOnly&&state.recipient===email.trim().toLowerCase()
  ?new URL(state.path,publicCatalogueUrl).href:"";

 return <div className="space-y-4">
  <form action={action} onChange={()=>setDismissed(state)}>
   <fieldset disabled={pending} className="grid min-w-0 gap-4 sm:grid-cols-2">
    {lead&&<input type="hidden" name="lead_id" value={lead.id}/>}
    <label className="grid min-w-0 gap-1 text-sm font-semibold sm:col-span-2">Officine
     <select name="pharmacy_id" value={chosen} onChange={e=>{
      setChosen(e.target.value);
      if(!lead?.items)setEmail("");
     }} className={field}>
      <option value="">Nouvelle pharmacie ou prospect</option>
      {pharmacies.map(p=><option key={p.id} value={p.id}>{p.name} · {p.city||"Ville non renseignée"}</option>)}
     </select>
    </label>
    {!chosen&&<>
     <label className="grid gap-1 text-sm font-semibold">Nom de la pharmacie
      <input name="name" value={name} onChange={e=>setName(e.target.value)} required minLength={2} maxLength={180} className={field}/>
     </label>
     <label className="grid gap-1 text-sm font-semibold">Ville
      <input name="city" value={city} onChange={e=>setCity(e.target.value)} required minLength={2} maxLength={120} className={field}/>
     </label>
    </>}
    <label className="grid gap-1 text-sm font-semibold sm:col-span-2">E-mail professionnel du pharmacien
     <input name="email" type="email" value={email} onChange={e=>setEmail(e.target.value)}
      readOnly={!!lead?.items} required maxLength={254} className={field}/>
    </label>
    <fieldset className="grid min-w-0 gap-3 sm:col-span-2 sm:grid-cols-2">
     <legend className="mb-2 text-sm font-semibold">Accès à transmettre</legend>
     {[
      {restricted:false,title:"Tarifs pro de l’officine",text:"Accès sans compte aux prix HT disponibles de toutes les marques autorisées. Le pharmacien vérifie son e-mail pour transmettre sa demande. Après activation, il se connecte à son compte."},
      {restricted:true,title:"Présentation restreinte",text:"Les tarifs K-beauty restent masqués. Ce lien de présentation ne permet pas d’activer un compte."},
     ].map(option=><label key={option.title} className={"flex cursor-pointer items-start gap-3 rounded-xl border p-4 text-sm "+(presentationOnly===option.restricted?"border-[#254237] bg-[#f3f8f7]":"border-[#dce5e9] bg-white")}>
      <input type="radio" name="presentation_without_korean_terms" value={option.restricted?"yes":"no"}
       checked={presentationOnly===option.restricted} onChange={()=>setPresentationOnly(option.restricted)} className="mt-1 accent-[#254237]"/>
      <span><strong>{option.title}</strong><span className="mt-1 block text-xs leading-5 text-[#405566]">{option.text}</span></span>
     </label>)}
    </fieldset>
    {!!lead?.items&&!presentationOnly&&<p className="rounded-lg bg-[#edf3e9] p-3 text-xs font-semibold text-[#254237] sm:col-span-2">
     Le pharmacien pourra récupérer sa sélection ({lead.items} réf.) après vérification de son e-mail.
    </p>}
    <p className="rounded-lg bg-[#fff4e8] p-3 text-sm leading-5 text-[#723809] sm:col-span-2">
     Tant que le lien est accessible sans compte, toute personne qui le possède peut consulter les tarifs autorisés. Envoyez-le uniquement à l’officine indiquée.
    </p>
    <button type="submit" className={primary+" justify-self-start sm:col-span-2"}>{pending?"Création…":"Générer le lien privé"}</button>
   </fieldset>
  </form>
  {show&&state.error&&<p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{state.error}</p>}
  {url&&<ReadyLink key={url} url={url} result={state}/>}
 </div>;
}
