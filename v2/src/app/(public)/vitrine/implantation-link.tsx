import Link from "next/link";

export const implantationLabel="Demander les conditions d’implantation";

export function implantationHref(slug?:string,productId?:string){
 const params=new URLSearchParams();
 if(slug)params.set("marque",slug);
 if(productId)params.set("references",productId);
 return "/vitrine"+(params.size?"?"+params.toString():"")+"#contact";
}

export function ImplantationLink({slug,productId,className}:{slug?:string;productId?:string;className?:string}){
 return <Link href={implantationHref(slug,productId)} className={className??"flex min-h-11 w-full items-center justify-center rounded-xl bg-[#254638] px-2 py-2 text-center text-xs font-bold leading-tight text-white hover:bg-[#345847]"}>{implantationLabel}</Link>;
}
