import "server-only";
import {brandTerms,maskSteps} from "./implantation";
// Only add the indicative pharmacy schedule to a matching authorised
// base rate. Existing account or product tiers always take precedence.
export function maskSchedule(catalogueCents:number|null,encoded=process.env.TR1_BIODANCE_MASK_TIERS_CENTS){
 const cents=(encoded??"").split(",").map(Number);
 if(cents.length!==maskSteps.length||cents[0]!==catalogueCents||
  cents.some((n,i)=>!Number.isSafeInteger(n)||n<=0||(i>0&&n>cents[i-1])))return [];
 return maskSteps.map((min_qty,i)=>({min_qty,price_ht:cents[i]/100}));
}
export function privateTerms(slug:string){
 if(slug==="vog-protect")return "Franco général de 150 € HT hors opérations spéciales. Pour les sérums éligibles seuls, franco de 199 € HT. Port à confirmer pour un panier mixte.";
 if(slug==="mel-uniq")return "Paliers par référence à 6, 12, 24, 48 et 96 unités. Un testeur par référence dès 12 unités. Franco en métropole de 250 € HT. Première commande standard payable avant expédition. Disponibilité à confirmer.";
 if(slug==="mayilor")return "Colis de 12 unités. TR1 confirme le franco et le délai de livraison lors de votre demande.";
 return brandTerms(slug).join(". ");
}

