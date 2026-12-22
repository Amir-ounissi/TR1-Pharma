import {VogDetail} from "@/app/(public)/vitrine/vog-protect/produits/[ref]/vog-detail";
export const dynamic = "force-dynamic";
export const metadata={title:"Fiche privée Vog Protect | TR1 PHARMA",robots:{index:false,follow:false,nocache:true},referrer:"no-referrer" as const};
export default async function Page({params}:{params:Promise<{token:string;ref:string}>}){
  const {token,ref}=await params;
  return <VogDetail token={token} reference={ref}/>;
}
