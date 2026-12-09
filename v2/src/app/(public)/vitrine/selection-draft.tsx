"use client";
import {useState,useSyncExternalStore} from "react";
const key="tr1-public-selection-draft-v1";
export const selectionLimit=40000;
export type SelectionItem={product_id:string;quantity:number};
const itemKey="tr1-public-selection-items-v1";
export function openSelectionDraft(slugs:string[],note:string,compact:string,items:SelectionItem[]){
 if(items.length>100||items.some(item=>item.quantity>5000)){window.alert("La reprise en ligne accepte jusqu’à 100 références et 5 000 unités par référence. Réduisez votre sélection ou exportez-la en CSV.");return;}
 const text=note.length<=selectionLimit?note:compact;
 if(text.length>selectionLimit){window.alert("Cette sélection dépasse la capacité de transmission. Exportez-la en CSV ou réduisez-la.");return}
 try{sessionStorage.setItem(key,text);sessionStorage.setItem(itemKey,JSON.stringify(items));window.location.assign("/vitrine?marques="+encodeURIComponent(slugs.join(","))+"&selection=1#contact")}catch{window.alert("Le stockage de ce navigateur est indisponible. Exportez votre sélection en CSV.")}
}
function subscribeDraft(onChange:()=>void){
 window.addEventListener("storage",onChange);
 return ()=>window.removeEventListener("storage",onChange);
}
function readDraft(storageKey:string){
 try{return window.sessionStorage.getItem(storageKey)}catch{return null}
}
const readServerDraft=()=>undefined;
type SelectionNoteProps={initialNote:string;fromSelection:boolean};
export function SelectionNote(props:SelectionNoteProps){
 return <SelectionNoteField key={JSON.stringify([props.fromSelection,props.initialNote])} {...props}/>;
}
function SelectionNoteField({initialNote,fromSelection}:SelectionNoteProps){
 const storedNote=useSyncExternalStore<string|null|undefined>(subscribeDraft,()=>fromSelection?readDraft(key):null,readServerDraft);
 const items=useSyncExternalStore(subscribeDraft,()=>fromSelection?readDraft(itemKey)??"":"",()=>"");
 const [noteOverride,setNote]=useState<string>();
 const note=noteOverride??(fromSelection?storedNote??"":initialNote);
 const ready=!fromSelection||storedNote!==undefined;
 const missing=fromSelection&&!storedNote;
 return <>{fromSelection&&<><input type="hidden" name="selection" value="1"/><input type="hidden" name="selection_items" value={items}/></>}{fromSelection&&<span className="text-xs font-semibold text-[var(--catalogue-link)]">{!ready?"Chargement de votre sélection…":missing?"Votre sélection n’a pas pu être restaurée. Revenez au panier ou indiquez les références avant l’envoi.":"Votre sélection complète est jointe à la demande. Vous pouvez ajouter vos instructions."}</span>}<textarea name="note" rows={fromSelection?10:5} value={note} required={fromSelection} readOnly={!ready} maxLength={selectionLimit} onChange={e=>{setNote(e.target.value);if(fromSelection){try{sessionStorage.setItem(key,e.target.value)}catch{}}}} placeholder="Ex. : première implantation, extension de gamme, demande de rendez-vous ou de conditions commerciales…" className="rounded-xl border border-[var(--catalogue-line)] bg-[var(--catalogue-white)] px-4 py-3 text-sm font-medium text-[var(--catalogue-ink)] outline-none transition placeholder:text-[#aab2b2] focus:border-[#587c89] focus:bg-white focus:ring-4 focus:ring-[#587c89]/10"/>{fromSelection&&<span className="text-xs text-[var(--catalogue-muted)]">{note.length.toLocaleString("fr-FR")} / {selectionLimit.toLocaleString("fr-FR")} caractères</span>}</>
}
