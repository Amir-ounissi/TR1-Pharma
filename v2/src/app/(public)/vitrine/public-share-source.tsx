"use client";
import {useEffect,useRef} from "react";
import {shareCodePattern} from "@/lib/public-catalogue-links";

const key = "tr1-public-catalogue-share-v1";

export function PublicShareSource({initialCode,completed}:{initialCode:string;completed:boolean}) {
  const field=useRef<HTMLInputElement>(null);
  useEffect(()=>{
    let code=initialCode;
    try {
      if(completed){
        window.sessionStorage.removeItem(key);
        code="";
      }else if(initialCode){
        window.sessionStorage.setItem(key,initialCode);
      }else{
        const saved=window.sessionStorage.getItem(key)??"";
        code=shareCodePattern.test(saved)?saved:"";
      }
    }catch{code=completed?"":initialCode;}
    if(field.current)field.current.value=code;
  },[initialCode,completed]);
  return <input ref={field} type="hidden" name="public_share_code" defaultValue={completed?"":initialCode}/>;
}
