"use client";
import {useEffect,useState} from "react";
import {shareCodePattern} from "@/lib/public-catalogue-links";

const key = "tr1-public-catalogue-share-v1";

export function PublicShareSource({initialCode,completed}:{initialCode:string;completed:boolean}) {
  const [code,setCode]=useState(initialCode);
  useEffect(()=>{
    try {
      if(completed){window.sessionStorage.removeItem(key);setCode("");return;}
      if(initialCode){
        window.sessionStorage.setItem(key,initialCode);
        setCode(initialCode);
      }else{
        const saved=window.sessionStorage.getItem(key)??"";
        setCode(shareCodePattern.test(saved)?saved:"");
      }
    }catch{setCode(initialCode);}
  },[initialCode,completed]);
  return <input type="hidden" name="public_share_code" value={code}/>;
}
