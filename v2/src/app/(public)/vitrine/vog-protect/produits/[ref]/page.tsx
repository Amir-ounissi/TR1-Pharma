import {VogDetail} from "./vog-detail";
export const dynamic = "force-dynamic";
export const metadata={title:"Fiche Vog Protect | TR1 PHARMA",robots:{index:false,follow:true}};
export default async function Page({params}:{params:Promise<{ref:string}>}){
  return <VogDetail reference={(await params).ref}/>;
}
