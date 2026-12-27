import "server-only";
import {guides} from "./buyer-guides";
import {maskSteps} from "./implantation";
import {privateTerms} from "./private-terms.server";
import type {FreightGroup} from "./officine-cart";
import type {BoutiqueItem} from "@/components/catalogue/officine-boutique";

type Profile={
  family:string; headline:string; story:string; advice?:string; picks?:string[];
};
type Conditions={opening:string;details:string;delivery:string};
export type SalesBrand=Profile&Conditions&{
  slug:string; name:string; count:number; featured:string[]; advice:string;
};

const korea="Soins coréens";
const profiles:Record<string,Profile>={
  abib:{family:korea,headline:"Les brumes et masques Heartleaf",story:"La gamme Heartleaf se décline en brumes, lotions et masques. La marque propose aussi des masques en sachets et en boîtes.",
    advice:"Comparez la brume à vaporiser et la lotion à appliquer après le nettoyage. Proposez un masque en complément.",picks:["8809738597026","8809657118012"]},
  anua:{family:korea,headline:"Le nettoyage et les lotions Heartleaf",story:"Anua organise ses soins par ingrédient et par geste. La ligne Heartleaf permet de présenter une routine courte autour du nettoyage et de la lotion.",
    advice:"Placez l’huile nettoyante et la lotion côte à côte pour expliquer leur ordre d’application.",picks:["8809640732829","8800307370859"]},
  arencia:{family:korea,headline:"Les nettoyants à base de riz",story:"Arencia décline ses nettoyants au riz en plusieurs textures. Les sérums et les soins hydratants complètent la gamme.",
    advice:"Montrez deux textures de nettoyants et expliquez comment les faire mousser avant rinçage.",picks:["8809562191179","8809562191971"]},
  "beauty-of-joseon":{family:korea,headline:"Le riz et le ginseng dans le soin du visage",story:"Beauty of Joseon s’inspire du Hanbang, la tradition coréenne des ingrédients végétaux. Ses soins vont du nettoyage aux sérums et à la protection solaire."},
  biodance:{family:korea,headline:"Les masques hydrogel",story:"Biodance associe masques hydrogel, lotions, sérums et crèmes. Les sachets individuels permettent de découvrir la gamme avant de choisir un coffret."},
  celimax:{family:korea,headline:"Des routines autour de Dual Barrier et Noni",story:"Celimax décline ses soins en baumes, crèmes, ampoules et disques. La ligne Dual Barrier réunit des gestes de nettoyage et d’hydratation.",
    advice:"Présentez le baume puis la crème pour expliquer une routine du soir en deux gestes.",picks:["8809606852400","8809606850505"]},
  cosrx:{family:korea,headline:"Des soins ciblés, de l’essence à la crème",story:"COSRX réunit des soins à la mucine d’escargot, des nettoyants et des produits exfoliants. La gamme Advanced Snail permet de comparer les textures d’une essence et d’une crème."},
  "dr-althea":{family:korea,headline:"Les crèmes 147 et 345",story:"Dr. Althea propose des soins visage pour les peaux sensibles. Les crèmes 147 et 345 servent de repères pour présenter la gamme, qui comprend aussi des nettoyants et des sérums."},
  medicube:{family:korea,headline:"Des disques de soin aux crèmes capsules",story:"Medicube décline ses lignes en nettoyants, disques pré-imprégnés, sérums, crèmes et masques. La gamme Zero Pore illustre le geste du soin en disques."},
  "round-lab":{family:korea,headline:"Deux lignes à découvrir, Dokdo et Birch Juice",story:"Round Lab propose des produits de nettoyage et des soins hydratants. Les formats de la gamme 1025 Dokdo permettent de présenter les premières étapes de la routine.",
    advice:"Associez le nettoyant et la lotion Dokdo. Distinguez les formats de voyage des formats quotidiens.",picks:["8809738608364","8809657114731"]},
  skin1004:{family:korea,headline:"Les soins à la Centella de Madagascar",story:"SKIN1004 décline la Centella asiatica en huiles nettoyantes, mousses, ampoules et crèmes pour le visage.",
    advice:"Présentez le double nettoyage en deux gestes, d’abord l’huile puis la mousse.",picks:["8809576261110","8809576261127"]},
  "sungboon-editor":{family:korea,headline:"Green Tomato et Deep Collagen",story:"Sungboon Editor propose des soins concentrés et des masques. Les gammes Green Tomato et Deep Collagen se repèrent par leurs formats et leurs textures.",
    advice:"Distinguez le geste quotidien de l’ampoule et l’utilisation ponctuelle du masque.",picks:["8800253028712","8800253026121"]},
  "mel-uniq":{family:"Visage et cheveux",headline:"Un rituel pour les peaux riches en mélanine",story:"Mel’Uniq propose quatre soins visage, du nettoyage à l’hydratation. Le sérum biphase s’utilise seul ou se mélange à la poudre correctrice juste avant l’application."},
  mayilor:{family:"Visage et cheveux",headline:"Des sticks rechargeables pour cheveux texturés",story:"Mayilôr propose un shampoing, un masque et une crème coiffante en sticks solides pour les cheveux ondulés, bouclés, frisés et crépus."},
  bloomster:{family:"Bien-être",headline:"Champignons et micronutrition",story:"Bloomster réunit quatre associations à base de champignons et un spray de vitamines D3 et K2. Les formats et compositions se consultent sur les fiches produits."},
  noto:{family:"Bien-être",headline:"Du shampoing sec aux compléments",story:"La sélection Nōto distingue les soins capillaires et les compléments en capsules. Les deux teintes de shampoing sec permettent de présenter la gamme au rayon capillaire."},
  "vk-swiss":{family:"Bien-être",headline:"Le ghee suisse et les plantes ayurvédiques",story:"VK SWISS associe du ghee produit en Suisse à des ingrédients inspirés de l’Ayurvéda. Chaque formule en gélules se distingue par son ingrédient principal."},
  "vog-protect":{family:"Matériel et accessoires",headline:"Le matériel du quotidien en officine",story:"Vog Protect regroupe notamment des produits d’hygiène, des accessoires de soin, des piluliers et des sérums physiologiques.",
    advice:"Partez des besoins de réassort de l’officine. Vérifiez le nombre d’unités par colis avant de choisir le volume.",picks:["3667373008681","3667373011674"]},
};

const euros=(cents:number)=>new Intl.NumberFormat("fr-FR",{maximumFractionDigits:2}).format(cents/100)+" € HT";
function salesTerms(slug:string,freight:FreightGroup[],names:Map<string,string>):Conditions{
  const group=freight.find(g=>g.brands.includes(slug));
  const others=group?.brands.filter(b=>b!==slug&&names.has(b)).map(b=>names.get(b)!)??[];
  const one=group?.franco?.["1"],two=group?.franco?.["2"];
  const port="Minimum global et frais de port à confirmer avec TR1.";
  const shared=one?"Franco de "+euros(one)+" net"+(others.length?" en cumulant les achats de cette marque avec "+others.join(" et ")+", ou avec cette marque seule.":"."):port;
  const althesia=one?"Franco de "+euros(one)+" pour cette marque seule"+(two&&others.length?" ou "+euros(two)+" pour deux marques ("+[names.get(slug),...others].join(", ")+").":"."):port;
  switch(slug){
    case "vk-swiss":return {opening:"24 unités panachées minimum",details:"Par multiples de 6 par référence. Dès 12 unités payantes sur chacune des 6 références, 1 offerte par référence. L’implantation complète comprend 72 payées et 6 offertes.",delivery:"En réassort, le minimum global de 24 et les unités offertes d’implantation ne s’appliquent plus. Port à confirmer."};
    case "bloomster":return {opening:"Dès 3 unités par référence",details:"Sur une même référence éligible, 6 achetées donnent droit à 1 offerte et 12 achetées à 3 offertes. Ces deux paliers ne se cumulent pas.",delivery:althesia};
    case "noto":return {opening:"Dès 3 unités par référence",details:"Choisissez les références disponibles dans cette sélection. TR1 confirme la disponibilité avant transmission.",delivery:althesia};
    case "beauty-of-joseon":case "dr-althea":return {opening:"Par 6 unités par référence",details:"Sélectionnez un ou plusieurs lots de 6 pour chaque référence.",delivery:shared};
    case "biodance":return {opening:"Masques panachés par 4 au total",details:"Cumulez les 4 masques unitaires éligibles par multiples de 4. Paliers communs à "+maskSteps.slice(0,-1).join(", ")+" et "+maskSteps.at(-1)+" masques selon le barème disponible. Caviar et boîtes de 4 hors cumul. Autres soins par 6, selon la fiche.",delivery:shared};
    case "medicube":return {opening:"Par 6 unités par référence",details:"Composez votre sélection par lots de 6 pour chaque produit.",delivery:port};
    case "cosrx":return {opening:"Sélection à l’unité",details:"Cartons de 120 unités maximum. Le fournisseur confirme le conditionnement de la sélection.",delivery:port};
    case "mayilor":return {opening:"Colis de 12 unités par référence",details:"Première commande et disponibilité sur demande.",delivery:privateTerms(slug)};
    case "mel-uniq":return {opening:"Dès 6 unités par référence",details:"Les paliers s’appliquent séparément à chaque référence.",delivery:privateTerms(slug)};
    case "vog-protect":return {opening:"Commande par colis",details:"Le nombre d’unités varie selon l’article. Lorsque le colisage reste à confirmer, la fiche est consultable sur demande.",delivery:privateTerms(slug)};
    default:return {opening:"Conditions à confirmer",details:"Préparez votre sélection à l’unité. TR1 doit confirmer le minimum d’implantation, le colisage, la disponibilité et la version destinée au marché européen.",delivery:"Franco et délais de livraison sur demande."};
  }
}

// Only build sheets from the commercial inventory after its permission filters.
export function salesBrandBook(items:BoutiqueItem[],freight:FreightGroup[]):SalesBrand[]{
  const groups=new Map<string,BoutiqueItem[]>();
  for(const item of items){
    const rows=groups.get(item.brandSlug)??[];
    rows.push(item);groups.set(item.brandSlug,rows);
  }
  const names=new Map([...groups].map(([key,rows])=>[key,rows[0].brand]));
  return [...groups].map(([slug,rows])=>{
    const name=names.get(slug)!;
    const profile:Profile=profiles[slug]??{family:"Autres",headline:name,story:"Découvrez les références disponibles pour votre officine."};
    const guide=guides[slug],picks=profile.picks??guide?.[2]??[];
    const eligible=rows.filter(r=>r.image&&r.cartProduct);
    const chosen=picks.map(ean=>eligible.find(p=>p.ean===ean)).filter((p):p is BoutiqueItem=>!!p);
    const featured=[...new Set([...chosen,...eligible].map(p=>p.id))].slice(0,2);
    return {slug,name,count:rows.length,headline:profile.headline,family:profile.family,story:profile.story,
      advice:profile.advice??guide?.[1]??"Comparez les formats selon les besoins du rayon.",featured,...salesTerms(slug,freight,names)};
  }).sort((a,b)=>a.name.localeCompare(b.name,"fr"));
}
