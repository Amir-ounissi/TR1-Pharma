"use client";
import {useState} from "react";
import galleries from "@/lib/catalogue/legacy-product-images.json";
const fallback:Record<string,string[]>=galleries;
const alternate:Record<string,string>={
 "/brand-assets/catalogue/8809598450561.webp":"/images/catalogue/2026-12/cosrx-8809598450561.jpg",
 "/brand-assets/catalogue/8809416470054.webp":"/images/catalogue/2026-12/cosrx-8809416470054.jpg",
};
export function ProductImage({src,productId,name,format,brand,className="",compact=false}:{src:string|null|undefined;productId?:string;name:string;format?:string|null;brand?:string;className?:string;compact?:boolean}){
 const [failed,setFailed]=useState<string[]>([]);
 const visible=[src,src?alternate[src]:null,...(productId?fallback[productId]??[]:[])].find(url=>url&&!failed.includes(url));
 if(visible)return <img key={visible} src={visible} alt={name} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={()=>setFailed(previous=>[...previous,visible])} className={className}/>;
 return <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[var(--catalogue-media)] px-2 py-3 text-center text-[var(--catalogue-muted)]" role="img" aria-label={name+" — photographie non disponible"}><svg viewBox="0 0 48 48" className={compact?"h-6 w-6":"h-12 w-12"} fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true"><rect x="8" y="8" width="32" height="32" rx="5"/><circle cx="18" cy="18" r="3"/><path d="m9 33 10-10 8 8 5-5 7 7"/></svg>{!compact&&<><span className="text-[10px] font-semibold uppercase tracking-wider">{brand}</span><span className="text-xs font-medium">Photographie non disponible</span>{format&&<span className="text-[10px]">{format}</span>}</>}</div>;
}
