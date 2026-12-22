import type {Metadata} from "next";
import {VogCatalogue} from "./vog-catalogue";
export const dynamic = "force-dynamic";
export const metadata:Metadata={
  title:"Vog Protect · Fournitures pour l’officine | TR1 PHARMA",
  description:"Matériel, consommables, hygiène et parapharmacie.",
  robots:{index:false,follow:true},
};
export default function Page(){return <VogCatalogue/>}
