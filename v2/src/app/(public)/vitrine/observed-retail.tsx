import {formatRecommendedRetailPrice,type ObservedRetailPrice} from "@/lib/public-catalogue";
import styles from "./catalogue-design.module.css";

type PriceFields={recommended_retail_ttc?:number|null;observed_retail?:ObservedRetailPrice|null};
export function RecommendedRetail({product,detail=false}:{product:PriceFields;detail?:boolean}){
 const shown=formatRecommendedRetailPrice(product.recommended_retail_ttc);
 if(!shown)return null;
 return <div className={detail?styles.shopRetailDetail:styles.shopRetail} data-price-kind="recommended-retail">
   <strong>{shown} <small>TTC</small></strong><span>Prix de vente conseillé</span>
 </div>;
}
export function ObservedRetail({product,detail=false}:{product:PriceFields;detail?:boolean}){
 if(product.recommended_retail_ttc!=null||!product.observed_retail)return null;
 const {value,observedOn,sellers}=product.observed_retail;
 const shown=formatRecommendedRetailPrice(value);
 if(!shown)return null;
 const date=new Intl.DateTimeFormat("fr-FR",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"}).format(new Date(observedOn));
 return <div className={detail?styles.shopRetailDetail:styles.shopRetail} data-price-kind="observed-retail">
   <strong>{shown} <small>TTC</small></strong>
   <span>Prix public constaté en ligne</span>
   {detail&&<><time dateTime={observedOn}>{date}</time><p>{sellers===1?"Prix public hors promotion relevé auprès d’une enseigne.":"Moyenne des prix publics hors promotion de "+sellers+" enseignes."} Ce n’est pas un prix conseillé communiqué par la marque.</p></>}
 </div>;
}
