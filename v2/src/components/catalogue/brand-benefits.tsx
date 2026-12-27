import {BadgePercent,GraduationCap,Megaphone} from "lucide-react";
import {brandBenefits,rebateDescription} from "@/lib/catalogue/brand-benefits";
import ui from "./brand-benefits.module.css";

type Props={slug:string};
export function BrandBadges({slug,compact=false}:{slug:string;compact?:boolean}){
  const benefits=brandBenefits(slug);
  if(!benefits)return null;
  const {animation,formation,rfa}=benefits;
  return <span role="group" aria-label="Accompagnement et avantages possibles" className={ui.row+(compact?" "+ui.compact:"")}>
    {animation&&<span className={ui.animation} title="Animation en officine sur demande, selon l’implantation">
      <Megaphone aria-hidden="true" size={14}/>Animation
    </span>}
    {formation&&<span className={ui.formation} title="Formation de l’équipe sur demande, selon l’implantation">
      <GraduationCap aria-hidden="true" size={15}/>Formation
    </span>}
    {rfa==="pack"&&<span className={ui.rebate} title={rebateDescription(rfa)??undefined}>
      <BadgePercent aria-hidden="true" size={14}/><span>RFA sur packs</span>
    </span>}
  </span>;
}

export function BrandBenefitNote({slug}:Props){
  const benefits=brandBenefits(slug);
  if(!benefits)return null;
  const rebate=rebateDescription(benefits.rfa);
  return <p className={ui.note}>Animation en officine{benefits.formation?" et formation de l’équipe":""} sur demande, selon les conditions d’implantation.{rebate&&<> {rebate}</>}</p>;
}
