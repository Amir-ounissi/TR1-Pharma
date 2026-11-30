"use client";
import {useCallback,useMemo,useSyncExternalStore} from "react";
export type Quantities=Record<string,number>;
export const cartKey=(slug:string)=>"tr1-assortment-v1-"+slug;
const favoriteKey="tr1-shop-favorites-v1";
const event="tr1-shop-change";
export function read(key:string){try{return typeof window==="undefined"?null:localStorage.getItem(key)}catch{return null}}
export function write(key:string,value:unknown){try{localStorage.setItem(key,JSON.stringify(value));window.dispatchEvent(new Event(event));}catch{}}
export function subscribe(cb:()=>void){window.addEventListener(event,cb);window.addEventListener("storage",cb);return()=>{window.removeEventListener(event,cb);window.removeEventListener("storage",cb)}}
function parse<T>(raw:string|null,fallback:T):T{try{return raw?JSON.parse(raw) as T:fallback}catch{return fallback}}
export function getQuantities(slug:string):Quantities{const data=parse<Quantities>(read(cartKey(slug)),{});return data&&typeof data==="object"&&!Array.isArray(data)?data:{}}
export function useBrandSelection(slug:string){const get=useCallback(()=>read(cartKey(slug))||"{}",[slug]);const raw=useSyncExternalStore(subscribe,get,()=>"{}");const quantities=useMemo(()=>{const data=parse<Quantities>(raw,{});return data&&typeof data==="object"&&!Array.isArray(data)?data:{}},[raw]);const setQuantities=useCallback((next:Quantities|((old:Quantities)=>Quantities))=>write(cartKey(slug),typeof next==="function"?next(getQuantities(slug)):next),[slug]);return [quantities,setQuantities] as const}
export function useFavorites(){const raw=useSyncExternalStore(subscribe,()=>read(favoriteKey)||"[]",()=>"[]");const ids=useMemo(()=>{const data=parse<string[]>(raw,[]);return Array.isArray(data)?data:[]},[raw]);const toggle=(id:string)=>{const data=parse<string[]>(read(favoriteKey),[]);const old=Array.isArray(data)?data:[];write(favoriteKey,old.includes(id)?old.filter(x=>x!==id):[...old,id])};return {ids,toggle}}
