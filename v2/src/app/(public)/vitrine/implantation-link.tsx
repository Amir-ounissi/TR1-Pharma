import Link from "next/link";
import styles from "./catalogue-design.module.css";

export const implantationLabel="Demander les conditions d’implantation";

export function implantationHref(slug?:string,productId?:string){
 const params=new URLSearchParams();
 if(slug)params.set("marque",slug);
 if(productId)params.set("references",productId);
 return "/vitrine"+(params.size?"?"+params.toString():"")+"#contact";
}

export function ImplantationLink({slug,productId,className}:{slug?:string;productId?:string;className?:string}){
 return <Link href={implantationHref(slug,productId)} className={className??styles.primary}>{implantationLabel}</Link>;
}
