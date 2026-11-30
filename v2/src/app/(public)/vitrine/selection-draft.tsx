"use client";
import {useEffect,useState} from "react";
const key="tr1-public-selection-draft-v1";
export const selectionLimit=40000;
export function openSelectionDraft(slugs:string[],note:string,compact:string){
 const text=note.length<=selectionLimit?note:compact;
 if(text.length>selectionLimit){window.alert("Cette sélection dépasse la capacité de transmission. Exportez-la en CSV ou réduisez-la.");return}
 try{sessionStorage.setItem(key,text);window.location.assign("/vitrine?marques="+encodeURIComponent(slugs.join(","))+"&selection=1#contact")}catch{window.alert("Le stockage de ce navigateur est indisponible. Exportez votre sélection en CSV.")}
}
export function SelectionNote({initialNote,fromSelection}:{initialNote:string;fromSelection:boolean}){
 const [note,setNote]=useState(initialNote),[ready,setReady]=useState(!fromSelection),[missing,setMissing]=useState(false);
 useEffect(()=>{if(!fromSelection){setNote(initialNote);setReady(true);setMissing(false);return}try{const saved=sessionStorage.getItem(key);setNote(saved||"");setMissing(!saved)}catch{setMissing(true)}setReady(true)},[initialNote,fromSelection]);
 return <>{fromSelection&&<input type="hidden" name="selection" value="1"/>}{fromSelection&&<span className="text-xs font-semibold text-[#31576a]">{!ready?"Chargement de votre sélection…":missing?"Votre sélection n’a pas pu être restaurée. Revenez au panier ou indiquez les références avant l’envoi.":"Votre sélection complète est jointe à la demande. Vous pouvez ajouter vos instructions."}</span>}<textarea name="note" rows={fromSelection?10:5} value={note} required={fromSelection} readOnly={!ready} maxLength={selectionLimit} onChange={e=>{setNote(e.target.value);if(fromSelection){try{sessionStorage.setItem(key,e.target.value)}catch{}}}} placeholder="Ex. : première implantation, extension de gamme, demande de rendez-vous ou de conditions commerciales…" className="rounded-xl border border-[#d9e0df] bg-[#fdfdfb] px-4 py-3 text-sm font-medium text-[#142941] outline-none transition placeholder:text-[#aab2b2] focus:border-[#587c89] focus:bg-white focus:ring-4 focus:ring-[#587c89]/10"/>{fromSelection&&<span className="text-xs text-[#64747c]">{note.length.toLocaleString("fr-FR")} / {selectionLimit.toLocaleString("fr-FR")} caractères</span>}</>
}
