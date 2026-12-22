import {VogCatalogue} from "@/app/(public)/vitrine/vog-protect/vog-catalogue";
export const dynamic = "force-dynamic";
export const metadata={title:"Barème privé Vog Protect | TR1 PHARMA",robots:{index:false,follow:false,nocache:true},referrer:"no-referrer" as const};
export default async function Page({params}:{params:Promise<{token:string}>}){
  return <VogCatalogue token={(await params).token}/>;
}
