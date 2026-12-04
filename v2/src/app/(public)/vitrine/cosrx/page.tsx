import type {Metadata} from "next";
import {permanentRedirect} from "next/navigation";
export const metadata:Metadata={title:"COSRX | TR1 PHARMA",description:"Découvrez la gamme COSRX et ses références dans le catalogue professionnel TR1 PHARMA."};
export default function CosrxCataloguePage(){permanentRedirect("/vitrine/brands/cosrx");}
