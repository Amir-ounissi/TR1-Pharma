import {formatRecommendedRetailPrice,type ObservedRetailPrice} from "@/lib/public-catalogue";
import styles from "./catalogue-design.module.css";

type PriceFields={recommended_retail_ttc?:number|null;observed_retail?:ObservedRetailPrice|null};
export function ObservedRetail({product,detail=false}:{product:PriceFields;detail?:boolean}){
 if(product.recommended_retail_ttc!=null||!product.observed_retail)return null;
 const {value,observedOn,sellers}=product.observed_retail;
 const shown=formatRecommendedRetailPrice(value);
 if(!shown)return null;
 const date=new Intl.DateTimeFormat("fr-FR",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"}).format(new Date(observedOn));
 return <div className={detail?"mt-4 inline-grid gap-1 rounded-xl border border-[#d9e2d2] bg-[#ecf0e6] px-4 py-3 text-[#335145]":styles.shopRetail} data-price-kind="observed-retail">
   <span>PVC observé sur internet</span>
   <strong>{shown} <small>TTC</small></strong>
   <time dateTime={observedOn}>{date}</time>
   {detail&&<p className="text-xs leading-5">{sellers===1?"Prix public hors promotion relevé auprès d’une enseigne.":"Moyenne des prix publics hors promotion de "+sellers+" enseignes."} Ce n’est pas un prix conseillé communiqué par la marque.</p>}
 </div>;
}
