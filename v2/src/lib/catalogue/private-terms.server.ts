import "server-only";
import {brandTerms} from "./implantation";
export function privateTerms(slug:string){
 if(slug==="vog-protect")return "Franco général de 150 € HT hors opérations spéciales. Pour les sérums éligibles seuls, franco de 199 € HT. Port à confirmer pour un panier mixte.";
 if(slug==="mel-uniq")return "Paliers par référence à 6, 12, 24, 48 et 96 unités. Un testeur par référence dès 12 unités. Franco en métropole de 250 € HT. Première commande standard payable avant expédition. Disponibilité à confirmer.";
 if(slug==="mayilor")return "Colis de 12 unités. TR1 confirme le franco et le délai de livraison lors de votre demande.";
 return brandTerms(slug).join(". ");
}

