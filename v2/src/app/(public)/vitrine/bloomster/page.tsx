import type {Metadata} from "next";
import {permanentRedirect} from "next/navigation";
export const metadata:Metadata={title:"Bloomster | TR1 PHARMA",description:"Découvrez la gamme Bloomster et ses références dans le catalogue professionnel TR1 PHARMA."};
export default function BloomsterCataloguePage(){permanentRedirect("/vitrine/brands/bloomster");}
