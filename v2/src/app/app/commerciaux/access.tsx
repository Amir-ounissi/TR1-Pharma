"use client";
import {useActionState,useState} from "react";
import type {SalesLink} from "@/lib/catalogue/sales-order";
import {saveAccess,decideOrder,type Result} from "./actions";

type Directory={
  links:SalesLink[];
  brands:{name:string;slug:string}[];
  pharmacies:{id:string;name:string;city:string|null}[];
};
const main="min-h-11 rounded-lg bg-[#254237] px-4 py-2 text-sm font-bold text-white disabled:opacity-50";
const plain="min-h-11 rounded-lg border border-[#d6dfdb] bg-white px-4 py-2 text-sm font-semibold text-[#142941] disabled:opacity-50";
const danger="min-h-11 rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-800 disabled:opacity-50";
const option="flex min-h-11 min-w-0 items-center gap-2 rounded-lg border px-3 py-2 text-sm has-checked:border-[#42765a] has-checked:bg-[#edf5f0]";
const box="size-4 shrink-0 accent-[#254237]";
const hint="text-sm leading-5 text-[#526474]";
const panel="space-y-4 rounded-xl border bg-white p-4 sm:p-5";
const blank:Result={};

function Message({state}:{state:Result}){
  if(state.error)return <p role="alert" className="text-sm font-semibold text-red-800">{state.error}</p>;
  return state.message?<p role="status" className="text-sm font-semibold text-[#254237]">{state.message}</p>:null;
}
function Generated({created,close}:{created:NonNullable<Result["created"]>;close:()=>void}){
  const [copied,setCopy]=useState<"ready"|"ok"|"manual">("ready");
  return <section className={panel}>
    <h3 role="status" className="font-bold">Lien privé de {created.name}</h3>
    <p className={hint}>Copiez le lien maintenant. Il ne sera plus affiché à la fermeture. Aucun message n’a été envoyé.</p>
    <p className="rounded-lg bg-[#fff4e6] p-3 text-sm text-[#784512]">Confidentiel · Réservez ce lien à {created.name}. Toute personne qui le possède peut voir les prix autorisés et soumettre un bon en son nom.</p>
    <input className="min-h-11 w-full min-w-0 rounded-lg border p-3 font-mono text-sm" aria-label="Lien commercial à copier" readOnly value={created.url} onFocus={e=>e.currentTarget.select()}/>
    <div className="flex flex-wrap gap-2">
      <button type="button" className={main} onClick={async()=>{
        try{await navigator.clipboard.writeText(created.url);setCopy("ok")}catch{setCopy("manual")}
      }}>{copied==="ok"?"Lien copié":"Copier le lien"}</button>
      <a href={created.url} className={plain+" inline-flex items-center"} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">Ouvrir le catalogue</a>
      <button type="button" className={plain} onClick={close}>Fermer</button>
    </div>
    {copied==="manual"&&<p role="alert" className={hint}>Sélectionnez le lien et copiez-le manuellement.</p>}
  </section>;
}

type Editing={op:"create"|"edit"|"revoke"|"claim";id:string};
function Editor({brands,pharmacies,current,op,close}:Omit<Directory,"links">&{current?:SalesLink;op:Editing["op"];close:()=>void}){
  const [state,dispatch,pending]=useActionState(saveAccess,blank);
  const [name,setName]=useState(current?.name??"");
  const [selected,select]=useState<string[]>(()=>current?.slugs??(op==="create"?brands.filter(b=>b.slug!=="vitalora").map(b=>b.slug):[]));
  const [offices,allow]=useState<string[]>(current?.pharmacy_ids??[]);
  const [q,setQ]=useState("");
  if(state.created)return <Generated created={state.created} close={close}/>;
  if(state.message)return <div className={panel}><Message state={state}/><button type="button" className={plain} onClick={close}>Fermer</button></div>;
  const revoking=op==="revoke",claiming=op==="claim";
  const search=q.trim().toLocaleLowerCase("fr");
  const visible=pharmacies.filter(p=>(p.name+" "+(p.city??"")).toLocaleLowerCase("fr").includes(search));
  return <form action={dispatch} className={panel}>
    <input type="hidden" name="op" value={op}/>
    <input type="hidden" name="id" value={current?.id??""}/>
    <input type="hidden" name="name" value={name}/>
    {selected.map(b=><input key={b} type="hidden" name="brand" value={b}/>)}
    {offices.map(id=><input key={id} type="hidden" name="pharmacy" value={id}/>)}
    <fieldset disabled={pending} className="min-w-0 space-y-4">
      <h3 className="font-bold">{revoking?"Révoquer le lien de "+name+" ?":claiming?"Récupérer le lien de "+name:current?"Accès de "+name:"Nouveau lien commercial"}</h3>
      {claiming?<p className={hint}>Le lien s’affichera une seule fois. Préparez-vous à le copier pour le transmettre uniquement à {name}. Aucun message ne sera envoyé.</p>:revoking?<p className={hint}>Le catalogue et la saisie seront bloqués pour ce lien. Les bons déjà reçus resteront disponibles.</p>:<>
        {!current&&<label className="grid gap-1 text-sm font-semibold">Nom du commercial
          <input required value={name} onChange={e=>setName(e.target.value)} maxLength={100} autoComplete="off" className="min-h-11 min-w-0 rounded-lg border px-3 text-base font-normal"/>
        </label>}
        <fieldset className="min-w-0">
          <legend className="mb-2 text-sm font-semibold">Marques autorisées · {selected.length} sur {brands.length}</legend>
          {op==="create"&&<p className={hint+" mb-2"}>Par défaut, toutes les marques disponibles sauf Vitalora sont cochées. Ajustez la sélection avant de créer le lien.</p>}
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {brands.map(b=><label key={b.slug} className={option}>
              <input type="checkbox" className={box} checked={selected.includes(b.slug)} onChange={e=>select(e.target.checked?[...selected,b.slug]:selected.filter(s=>s!==b.slug))}/>
              <span>{b.name}</span></label>)}
          </div>
        </fieldset>
        <details className="rounded-lg border p-3">
          <summary className="cursor-pointer text-sm font-semibold">Officines proposées à la saisie · {offices.length}</summary>
          <p className={hint+" mt-2"}>Seuls les noms et villes cochés seront visibles. La saisie manuelle reste disponible.</p>
          {pharmacies.length>0&&<input type="search" value={q} onChange={e=>setQ(e.target.value)} aria-label="Chercher une officine" placeholder="Nom ou ville" className="my-3 min-h-11 w-full rounded-lg border px-3 text-base"/>}
          <div className="grid max-h-64 gap-1 overflow-y-auto sm:grid-cols-2">
            {visible.map(p=><label key={p.id} className={option}>
              <input type="checkbox" className={box} checked={offices.includes(p.id)} onChange={e=>allow(e.target.checked?[...offices,p.id]:offices.filter(id=>id!==p.id))}/>
              <span className="break-words">{p.name}{p.city&&" · "+p.city}</span></label>)}
            {!visible.length&&<p className={hint}>Aucune officine disponible pour cette sélection.</p>}
          </div>
        </details>
        <p className="rounded-lg bg-[#fff4e6] p-3 text-sm text-[#784512]">{current?"Les changements s’appliqueront au lien existant.":"Ce lien restera actif jusqu’à révocation."} Toute personne disposant du lien pourra consulter les tarifs autorisés et soumettre un bon au nom du commercial. Gardez-le confidentiel.</p>
      </>}
      <Message state={state}/>
      <div className="flex flex-wrap gap-2">
        <button type="submit" className={revoking?danger:main} disabled={!revoking&&(!name.trim()||!selected.length)}>{pending?"Enregistrement…":revoking?"Confirmer la révocation":claiming?"Afficher le lien confidentiel":current?"Enregistrer les accès":"Créer le lien privé"}</button>
        <button type="button" className={plain} onClick={close}>Annuler</button>
      </div>
    </fieldset>
  </form>;
}

export function Access({links,brands,pharmacies}:Directory){
  const [editing,edit]=useState<Editing|null>(null);
  const current=links.find(l=>l.id===editing?.id);
  const active=links.filter(l=>!l.revoked_at&&(l.expires_at==="infinity"||Date.parse(l.expires_at)>Date.now()));
  return <section id="acces" className="scroll-mt-6 space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-xl font-bold">Accès commerciaux</h2>
      {!editing&&<button type="button" onClick={()=>edit({op:"create",id:""})} className={main}>Créer un accès</button>}
    </div>
    {editing&&<Editor key={editing.id+editing.op} brands={brands} pharmacies={pharmacies} op={editing.op} current={current} close={()=>edit(null)}/>}
    {!active.length&&!editing&&<p className={hint}>Aucun lien commercial actif.</p>}
    {active.map(l=><div key={l.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-white p-4">
      <div className="min-w-0 flex-1 basis-60">
        <h3 className="break-words font-bold">{l.name}{l.unclaimed&&<span className="ml-2 inline-flex rounded-lg bg-[#fff4e6] px-2 py-1 text-xs text-[#784512]">Lien à récupérer</span>}</h3>
        <p className={hint}>{l.slugs.length} marque(s) · {l.pharmacy_ids.length} officine(s) · {l.expires_at==="infinity"?"Sans échéance":"Expire le "+new Date(l.expires_at).toLocaleDateString("fr-FR",{timeZone:"Europe/Paris"})}</p>
        <p className="mt-1 text-xs leading-5 text-[#526474]">{l.slugs.map(s=>brands.find(b=>b.slug===s)?.name??s).join(" · ")}</p>
      </div>
      {!editing&&<div className="flex flex-wrap gap-2">
        {l.unclaimed&&<button type="button" className={main} onClick={()=>edit({op:"claim",id:l.id})}>Récupérer le lien de {l.name}</button>}
        <button type="button" className={plain} onClick={()=>edit({op:"edit",id:l.id})}>Modifier</button>
        <button type="button" className={danger} onClick={()=>edit({op:"revoke",id:l.id})}>Révoquer</button>
      </div>}
    </div>)}
  </section>;
}

export function Decision({id}:{id:string}){
  const [state,dispatch,pending]=useActionState(decideOrder,blank);
  const [status,choose]=useState<"approved"|"declined"|null>(null);
  return <form action={dispatch} className="space-y-3">
    <Message state={state}/>
    <input type="hidden" name="id" value={id}/>
    {status?<><input type="hidden" name="status" value={status}/>
      <p className={hint}>Confirmer {status==="approved"?"la validation interne":"le refus"} de ce bon ? Aucun envoi au laboratoire.</p>
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={pending} className={status==="approved"?main:danger}>{pending?"Enregistrement…":status==="approved"?"Confirmer la validation":"Confirmer le refus"}</button>
        <button type="button" disabled={pending} className={plain} onClick={()=>choose(null)}>Annuler</button>
      </div>
    </>:<div className="flex flex-wrap gap-2">
      <button type="button" className={main} onClick={()=>choose("approved")}>Valider le bon</button>
      <button type="button" className={danger} onClick={()=>choose("declined")}>Refuser</button>
    </div>}
  </form>;
}
