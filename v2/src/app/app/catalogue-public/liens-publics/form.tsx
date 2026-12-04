"use client";
import {useActionState,useId,useRef,useState} from "react";
import {Check,Copy,ExternalLink} from "lucide-react";
import {createPublicShareLink,type PublicShareState} from "./actions";

export function PublicShareCopy({url}:{url:string}) {
 const id=useId(),input=useRef<HTMLInputElement>(null);
 const [message,setMessage]=useState("");
 const copy=async()=>{
  try {await navigator.clipboard.writeText(url);setMessage("Lien copié");}
  catch {input.current?.focus();input.current?.select();setMessage("Sélectionné : utilise Copier.");}
 };
 return <div className="min-w-0">
  <label htmlFor={id} className="sr-only">Lien public à partager</label>
  <div className="flex flex-wrap gap-2">
   <input ref={input} id={id} className="min-h-11 w-full min-w-0 flex-1 basis-44 rounded-lg border bg-white px-3 text-xs" value={url} readOnly onFocus={e=>e.currentTarget.select()}/>
   <button type="button" onClick={copy} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#254237] px-3 text-xs font-bold text-white">{message==="Lien copié"?<Check size={15}/>:<Copy size={15}/>} Copier</button>
   <a className="inline-flex min-h-11 items-center gap-2 rounded-lg border px-3 text-xs font-bold" href={url} target="_blank" rel="noopener noreferrer">Ouvrir <ExternalLink size={14} aria-hidden="true"/></a>
  </div>
  {message&&<p role="status" className="mt-1 text-xs text-[#315947]">{message}</p>}
 </div>;
}

export function PublicShareForm({pharmacies}:{pharmacies:{id:string;name:string;city:string|null}[]}) {
 const [state,action,pending]=useActionState(createPublicShareLink,{} as PublicShareState);
 const [pharmacy,setPharmacy]=useState("");
 return <div>
  <form action={action} aria-busy={pending} className="mt-4 grid items-end gap-4 md:grid-cols-[1fr_1fr_auto]">
   <label className="grid min-w-0 gap-1 text-sm font-bold">Officine existante
    <select name="pharmacyId" value={pharmacy} onChange={e=>setPharmacy(e.target.value)} className="min-h-11 w-full min-w-0 rounded-lg border bg-white px-3 text-base font-normal sm:text-sm">
      <option value="">Aucune · prospect ou relais</option>
      {pharmacies.map(p=><option key={p.id} value={p.id}>{p.name}{p.city?" · "+p.city:""}</option>)}
    </select>
   </label>
   <label className="grid min-w-0 gap-1 text-sm font-bold">Nom du prospect ou du relais
    <input name="label" placeholder="Ex. Pharmacie du Centre ou Othman · Animateur" maxLength={120} minLength={2} required={!pharmacy} disabled={!!pharmacy} className="min-h-11 w-full rounded-lg border bg-white px-3 text-base font-normal disabled:bg-[#f1f3ef] sm:text-sm"/>
   </label>
   <button type="submit" disabled={pending} className="min-h-11 rounded-lg bg-[#254237] px-4 py-2 text-sm font-bold text-white disabled:opacity-60">{pending?"Création…":"Créer le lien public"}</button>
  </form>
  {state.error&&<p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">{state.error}</p>}
  {state.url&&<div className="mt-4 rounded-xl border border-[#d6e3d7] bg-[#f0f5ee] p-4"><p className="mb-2 text-sm font-bold">Lien public prêt · {state.label}</p><PublicShareCopy key={state.url} url={state.url}/></div>}
 </div>;
}
