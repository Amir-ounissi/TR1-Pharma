// Public packing rules. Never derive an order minimum from a free-shipping threshold.
export const maskCodes=["8809937361718","8809937361725","8809891184583","8809891184569"];
export const maskSteps=[12,24,40,96,200];
export const introductionOnly=(slug:string)=>slug==="mel-uniq"||slug==="mayilor";
export function quantityRule(slug:string,ean?:string|null):{min:number;step:number}|null{
  if(ean==="8809891184606"||ean==="8809968132714")return null;
  switch(slug){
    case "biodance": if(maskCodes.includes(ean??""))return {min:1,step:1};
      return {min:6,step:6};
    case "beauty-of-joseon":case "dr-althea":case "medicube":case "vk-swiss":return {min:6,step:6};
    case "cosrx":return {min:1,step:1};
    case "vitalora":return {min:3,step:3};
    case "bloomster":case "noto":return {min:3,step:1};
    default:return null;
  }
}
const amalfi="Franco de 250 € HT net en cumulant Beauty of Joseon, Biodance et Dr. Althea, ou avec une seule de ces marques.";
const althesia="Franco Althesia de 200 € HT pour une marque, 300 € pour deux et 400 € pour trois parmi Vitalora, Bloomster et Nōto.";
const amalfi2027Terms:[string,string]=["Conditions sur demande","Tarifs HT indicatifs hors livraison. Conditionnement, disponibilité, version destinée au marché européen, minimum et livraison à confirmer avant commande."];
const terms:Record<string,[string,string]>={
 abib:amalfi2027Terms, anua:amalfi2027Terms, arencia:amalfi2027Terms, celimax:amalfi2027Terms, "round-lab":amalfi2027Terms, skin1004:amalfi2027Terms, "sungboon-editor":amalfi2027Terms,
 "beauty-of-joseon":["Par 6 unités par référence",amalfi],
 "biodance":["Masques par 4 au total, autres soins par 6","Panachez les quatre masques éligibles. Les paliers de 12, 24, 40, 96 et 200 s’appliquent au total des masques. "+amalfi],
 "dr-althea":["Par 6 unités par référence",amalfi],
 "vk-swiss":["Dès 24 unités panachées","Par 6 par référence. Pour une implantation complète, commandez 12 unités de chacune des 6 références. Vous recevez 1 unité offerte par référence, soit 72 facturées et 6 offertes."],
 "bloomster":["Dès 3 unités par référence","Pour une même référence, 1 unité offerte pour 6 achetées ou 3 pour 12. "+althesia],
 "vitalora":["Par 3 unités par référence","Paliers par référence à 3, 6, 12, 24, 48 et 72 unités. "+althesia],
 "noto":["Dès 3 unités sur les références éligibles","Seules les références portant le bouton d’ajout sont disponibles sur demande. "+althesia],
 "cosrx":["Sélection à l’unité","Cartons de 120 unités maximum. Le fournisseur confirme le minimum de commande, les conditionnements et les frais de port selon votre sélection."],
 "medicube":["Par 6 unités par référence","Le fournisseur confirme le minimum global et les frais de port selon votre sélection."],
 "mayilor":["Présentation sur demande","Sélectionnez les soins qui vous intéressent pour recevoir les modalités de première commande et les délais de livraison."],
 "mel-uniq":["Présentation sur demande","Demandez les conditions de première commande, les paliers par référence et les modalités des testeurs."],
 "vog-protect":["Commande depuis l’espace pro","Conditionnements selon les articles. Les tarifs d’achat, les paliers et les conditions de transport sont réservés aux officines connectées."]
};
export function brandTerms(slug:string):[string,string]{
 return Object.hasOwn(terms,slug)?terms[slug]:["Conditions sur demande","TR1 vous accompagne pour choisir les références et les quantités."];
}
export type Picked={id:string;slug:string;ean:string|null;name:string;format?:string|null;brand:string;qty:number};
export function eligibility(slug:string,ean:string|null,requestable?:boolean){
 if(requestable!==true)return null;
 return quantityRule(slug,ean);
}
export function validPick(rule:{min:number;step:number}|null,qty:number){
 return !!rule&&Number.isSafeInteger(qty)&&qty>=rule.min&&qty<=5000&&(qty-rule.min)%rule.step===0;
}
export function maskRemainder(total:number){return (4-total%4)%4}
export function basketHints(items:Picked[]){
 const notes:string[]=[];
 const vk=items.filter(i=>i.slug==="vk-swiss");
 const paid=vk.reduce((n,x)=>n+x.qty,0);
 const missing=paid>0?Math.max(0,24-paid):0;
 if(missing)notes.push("VK Swiss · Ajoutez encore "+missing+" unités pour atteindre les 24 unités panachées de première commande.");
 if(vk.length===6&&vk.every(i=>i.qty>=12))notes.push("VK Swiss · Implantation complète, 6 unités offertes à confirmer pour une première commande.");
 const masks=items.filter(i=>i.slug==="biodance"&&maskCodes.includes(i.ean??"")).reduce((n,x)=>n+x.qty,0);
 if(masks){
   const next=maskSteps.find(n=>n>masks),level=maskSteps.filter(n=>n<=masks).at(-1);
   notes.push("Biodance · "+masks+" masque"+(masks>1?"s":"")+(level?", palier de "+level+" atteint":"")+(next?". Encore "+(next-masks)+" pour atteindre "+next+".":".")+" Tarif à confirmer.");
 }
 const missingMasks=maskRemainder(masks);
 if(missingMasks)notes.push("Biodance · Ajoutez "+missingMasks+" masque"+(missingMasks>1?"s":"")+" pour obtenir un multiple de 4, toutes variétés confondues.");
 return {notes,missing,missingMasks};
}
