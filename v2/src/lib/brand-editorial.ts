export type EditorialBlock = { title: string; text: string };
export type EditorialMedia = { src: string; alt: string; caption: string };
type BrandEditorial = { title: string; intro: string; steps: EditorialBlock[]; counter: string; media?: EditorialMedia[]; sourceLabel: string; source: string };
const asset = "/brand-assets/editorial/";

export const brandEditorial: Record<string, BrandEditorial> = {
  "mel-uniq": {
    title: "Les soins du teint pensés pour les peaux riches en mélanine",
    intro: "Mel’Uniq développe en France quatre soins du visage. La gamme s’articule autour d’une gestuelle signature : le sérum biphase s’utilise seul ou se mélange à la poudre correctrice juste avant l’application.",
    steps: [
      { title: "Nettoyer", text: "Le gel-en-huile s’applique sur peau sèche, s’émulsionne à l’eau puis se rince." },
      { title: "Cibler", text: "Le soir, le sérum agité s’utilise seul. La poudre s’emploie uniquement mélangée au sérum, sur les zones ciblées." },
      { title: "Hydrater", text: "La Crème Sorbet termine la routine visage et cou. Chaque soin peut aussi être présenté séparément, sauf la poudre." },
    ],
    counter: "Le présentoir, le stop-rayon et le dépliant transmis par la marque structurent l’explication en quatre gestes. Demandez à TR1 de confirmer les supports et l’accompagnement disponibles pour votre officine.",
    media: [
      { src: asset + "mel-uniq-gamme.jpg", alt: "Présentation Mel’Uniq avec les quatre soins du rituel visage", caption: "Visuel de gamme transmis par Mel’Uniq." },
      { src: asset + "mel-uniq-gestuelle.jpg", alt: "La gestuelle Mel’Uniq en trois étapes : doser, mélanger, appliquer", caption: "La gestuelle du duo sérum et poudre expliquée par la marque." },
      { src: asset + "mel-uniq-fiches-visuelles.jpg", alt: "Support Mel’Uniq présentant le nettoyant, le sérum, la poudre et la crème", caption: "Extrait du dépliant fournisseur : les quatre soins en un coup d’œil." },
    ], sourceLabel: "Site officiel Mel’Uniq", source: "https://meluniq.com/",
  },
  mayilor: {
    title: "Un rituel capillaire solide en sticks rechargeables",
    intro: "Inspirée de Mayotte et de Madagascar, Mayilôr développe des soins pour cheveux ondulés, bouclés, frisés et crépus. Sa gamme associe trois gestes en stick : laver, nourrir et coiffer.",
    steps: [
      { title: "Laver", text: "Le shampoing associe la rose musquée et la figue de barbarie. Il s’utilise sur cheveux mouillés." },
      { title: "Nourrir", text: "Le masque au karité et à la nigelle s’émulsionne avec de l’eau avant application sur les longueurs." },
      { title: "Coiffer", text: "La crème au moringa et au fruit de la passion s’applique sur cheveux humides, section par section." },
    ],
    counter: "Le coffret permet de présenter les trois gestes ensemble. La marque propose des supports de rayon et des tutoriels ; demander à TR1 les visuels et références disponibles en officine. Disponibilité professionnelle des recharges à confirmer.",
    media: [{ src: asset + "mayilor-gamme.jpg", alt: "Sticks Mayilôr et coffret rituel capillaire, photographiés pour la présentation fournisseur", caption: "Les trois sticks et le coffret, dans le dossier transmis par Mayilôr." }],
    sourceLabel: "La marque Mayilôr", source: "https://www.mayilor.com/pages/la-marque",
  },
  vitalora: {
    title: "La micronutrition, des ingrédients au conseil au comptoir",
    intro: "Le catalogue fournisseur et la formation Vitalora structurent une gamme de compléments par familles, avec des ingrédients identifiables, des formats variés et des conseils d’étiquetage à lire fiche par fiche.",
    steps: [
      { title: "Essentiels", text: "Comparer minéraux, vitamines et oméga 3 par actif, forme et format plutôt que par nombre de références." },
      { title: "Formules ciblées", text: "Identifier les associations (par exemple bacopa et safran) et les distinguer des produits à ingrédient principal." },
      { title: "Formats", text: "Expliquer la différence entre gélules, capsules, comprimés et poudres, en vérifiant le mode d’emploi sur la fiche." },
    ], counter: "S’appuyer sur les fiches et les supports de formation. Vérifier la composition, le conseil d’usage et la disponibilité sur l’étiquetage de la référence retenue.", sourceLabel: "Site officiel Vitalora", source: "https://vitalora.fr/",
  },
  bloomster: {
    title: "Cinq références pour présenter l’univers Bloomster",
    intro: "Le catalogue et la formation Bloomster distinguent quatre associations autour des champignons et un spray de vitamines D3 et K2. Les formats et compositions documentés sont consultables sur les fiches.",
    steps: [
      { title: "Champignons", text: "Les fiches distinguent notamment le cordyceps, le maitake, le shiitake et le lion’s mane." },
      { title: "Spray", text: "D3 K2 Vital apporte un autre format, facile à distinguer du reste de l’assortiment en gélules." },
      { title: "Lecture de gamme", text: "Présenter d’abord l’ingrédient qui caractérise chaque référence, puis comparer les associations." },
    ], counter: "Le fournisseur a transmis un support de formation. Pour le comptoir, s’appuyer sur les informations d’étiquetage de la référence, sans extrapoler des effets à toute la gamme.", media: [{ src: asset + "bloomster-catalogue.jpg", alt: "Couverture Bloomster avec trois flacons de la gamme", caption: "Visuel de gamme issu du catalogue transmis par Bloomster." }], sourceLabel: "Site officiel Bloomster", source: "https://www.bloomster.fr/",
  },
  noto: {
    title: "Des univers distincts, à présenter sans les mélanger",
    intro: "Le catalogue Althesia distingue plusieurs familles Nōto ainsi que des références Nū, Dermasense et Vetalis. Leur format, leur destination et leur disponibilité ne se présument pas d’une famille à l’autre.",
    steps: [
      { title: "Familles", text: "Parcourir la sélection par catégorie pour comparer des formats et usages cohérents." },
      { title: "Soins capillaires", text: "Repérer les variantes cheveux clairs et cheveux foncés dans l’assortiment Dermasense." },
      { title: "Statut produit", text: "Une fiche de présentation ne confirme pas la disponibilité commerciale. Les restrictions existantes restent en place." },
    ], counter: "Demander à TR1 la disponibilité, les documents et l’étiquetage des références retenues avant une implantation.", sourceLabel: "Marques Althesia Pharma", source: "https://althesiapharma.com/marques",
  },
  "vk-swiss": {
    title: "Six références autour du ghee suisse et de l’Ayurvéda",
    intro: "VK SWISS associe, selon la référence, du ghee suisse à des ingrédients inspirés de la tradition ayurvédique. Le catalogue distingue les formules en gélules par leur ingrédient principal.",
    steps: [
      { title: "Découvrir l’assortiment", text: "Ashwagandha, bacopa, curcuma, shatavari, shilajit et tribulus : six références à consulter séparément." },
      { title: "Comparer les fiches", text: "Comparer l’ingrédient principal, la composition et le format avant de construire la sélection." },
      { title: "Préparer le conseil", text: "Retrouver les conseils d’usage et précautions de chaque référence ; l’étiquetage fabricant fait foi." },
    ], counter: "Les supports réservés aux professionnels ne sont pas publiés. Demander à TR1 un échange sur l’assortiment et le matériel de formation disponible.", sourceLabel: "Site officiel VK SWISS", source: "https://www.vk-swiss.ch/",
  },
  "beauty-of-joseon": {
    title: "Le Hanbang traduit en routines visage",
    intro: "Beauty of Joseon s’inspire du Hanbang, la tradition coréenne des ingrédients végétaux. Dans le rayon, les produits s’organisent par geste : nettoyage, lotion ou sérum, hydratation et protection solaire.",
    steps: [
      { title: "Nettoyer", text: "Huiles et baumes se présentent par texture et par geste, sans les confondre avec les nettoyants à rincer." },
      { title: "Personnaliser", text: "Comparer les sérums par nom et ingrédients mis en avant, notamment le riz, le ginseng ou la centella selon la formule." },
      { title: "Terminer", text: "Distinguer hydratants et solaires et vérifier le format exact sur chaque fiche." },
    ], counter: "Une sélection courte peut s’organiser autour de quelques gestes lisibles. Vérifier les formats 30 et 60 ml avant de retenir un sérum.", sourceLabel: "Histoire officielle Beauty of Joseon", source: "https://beautyofjoseon.com/pages/about-beauty-of-joseon",
  },
  biodance: {
    title: "Les masques hydrogel et les soins qui les complètent",
    intro: "Biodance développe un univers de soins coréens où les masques hydrogel côtoient lotions, pads, crèmes et sérums.",
    steps: [
      { title: "Repérer les masques", text: "Comparer les versions Bio Collagen, Hydro Cera-nol, Sea Kelp et Niacinamide à partir de leur intitulé et de leur fiche." },
      { title: "Choisir un format", text: "Distinguer une unité, un lot et un format de soin complémentaire dans l’assortiment." },
      { title: "Construire le rayon", text: "Organiser la présentation par geste : masque, lotion ou pads, sérum et crème." },
    ], counter: "Présenter le masque comme un geste de soin distinct. Réserver les conseils de temps de pose à la notice du produit retenu.", sourceLabel: "Site officiel Biodance", source: "https://biodance.com/",
  },
  "dr-althea": {
    title: "Des soins coréens classés par geste et par texture",
    intro: "Le catalogue Dr. Althea réunit des références de nettoyage, des crèmes, des sérums et des brumes. Les numéros 147 et 345 désignent deux gammes à distinguer au comptoir.",
    steps: [
      { title: "Comparer les crèmes", text: "Présenter séparément la 147 Barrier Cream et la 345 Relief Cream ; ce ne sont pas deux formats d’un même produit." },
      { title: "Compléter", text: "Répartir les huiles, baumes nettoyants, sérums et brumes autour de la routine de la clientèle." },
      { title: "Vérifier le format", text: "Distinguer, par exemple, les brumes 60 et 100 ml quand les deux figurent dans l’assortiment." },
    ], counter: "Les fiches fabricant reliées permettent de vérifier la variante et l’étiquetage. Les compositions ne sont pas reportées d’un produit à l’autre.", sourceLabel: "Site officiel Dr. Althea", source: "https://doctoraltheaglobal.com/",
  },
  medicube: {
    title: "Une offre skincare organisée par ligne",
    intro: "Medicube propose plusieurs lignes de soins coréens. Les familles et formats de la vitrine aident à distinguer nettoyants, pads, sérums, crèmes capsule, masques et soins pour les yeux.",
    steps: [
      { title: "Identifier la ligne", text: "Repérer les intitulés PDRN Pink, Zero Pore, TXA et d’autres lignes sans transposer leurs compositions." },
      { title: "Présenter le geste", text: "Distinguer les pads du sérum ou de la crème dans une routine simple." },
      { title: "Vérifier la référence", text: "Comparer les formats, notamment pour les crèmes capsule et les soins ciblés." },
    ], counter: "Les produits cosmétiques figurant dans le catalogue sont à présenter séparément des appareils. Vérifier les conseils sur la fiche de la référence.", sourceLabel: "Site officiel Medicube", source: "https://medicube.us/fr/pages/brandstory",
  },
  cosrx: {
    title: "Les grandes familles COSRX, sans perdre les formats",
    intro: "Le catalogue fournisseur COSRX regroupe des soins organisés par étape ou ligne. Une même gamme peut exister en plusieurs contenances, voire en tube et en pot.",
    steps: [
      { title: "Nettoyer", text: "Distinguer gels, mousses et huiles, puis le format de découverte du grand format." },
      { title: "Personnaliser", text: "Repérer par exemple Advanced Snail, Full Fit Propolis, Hydrium ou Pure Fit Cica dans la sélection." },
      { title: "Vérifier la variante", text: "Comparer le nom, l’EAN et le format avant implantation. Les packshots ne sont complétés que sur les correspondances documentées." },
    ], counter: "Une sélection de démarrage peut se construire en trois gestes, sans reprendre tout le catalogue fournisseur d’un coup.", sourceLabel: "Site officiel COSRX", source: "https://www.cosrx.com/",
  },
};
