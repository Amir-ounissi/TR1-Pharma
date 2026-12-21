// Aperçu public éditorial TR1 PHARMA : aucune donnée de coûts fournisseurs ni conditions commerciales.
// Références en cours de validation ; aucun acte de vente dans cette section.
export type PublicPreviewProduct = {
  brand: string;
  name: string;
  category: string;
  format: string;
  ean: string;
  // Conserver les liens déjà diffusés pour les fiches initialement publiées sans EAN.
  keepNameKey?: boolean;
};
export const publicPreviewProducts: PublicPreviewProduct[] = [
  {
    "brand": "Beauty of Joseon",
    "name": "(EU) Glow Sun Stick",
    "category": "Solaires",
    "format": "14 g",
    "ean": "8809968135562"
  },
  {
    "brand": "Beauty of Joseon",
    "name": "(Set) Matte Sun Stick : Mugwort + Camelia Set",
    "category": "Coffrets",
    "format": "18 g x 2",
    "ean": "8809968130383"
  },
  {
    "brand": "Beauty of Joseon",
    "name": "(Set) Relief Sun : Rice + Probiotics Set",
    "category": "Coffrets",
    "format": "50 ml x 2",
    "ean": "8809782558905"
  },
  {
    "brand": "Beauty of Joseon",
    "name": "(Set) Relief Sun Aqua-Fresh : Rice + B5",
    "category": "Coffrets",
    "format": "50 ml x 2",
    "ean": "8809968130864"
  },
  {
    "brand": "Beauty of Joseon",
    "name": "2025 Ginseng Holiday Kit (Eye Patch + Eye Serum + Essence Water + Mini Mirror)",
    "category": "Coffrets",
    "format": "93 g + 30 ml + 150 ml",
    "ean": "8809968132592"
  },
  {
    "brand": "Beauty of Joseon",
    "name": "Apricot Blossom Peeling Gel",
    "category": "Exfoliants",
    "format": "100 ml",
    "ean": "8809738312872"
  },
  {
    "brand": "Beauty of Joseon",
    "name": "Calming Barrier Mask 18ml (10EA)",
    "category": "Masques",
    "format": "25 ml x 1 sheet — format à confirmer (titre source : 18 ml / 10EA)",
    "ean": "8809968132714"
  },
  {
    "brand": "Beauty of Joseon",
    "name": "Calming Barrier Serum",
    "category": "Sérums",
    "format": "30 ml",
    "ean": "8809968133124"
  },
  {
    "brand": "Beauty of Joseon",
    "name": "Calming Serum : Green Tea + Panthenol",
    "category": "Sérums",
    "format": "30 ml",
    "ean": "8809738316412"
  },
  {
    "brand": "Beauty of Joseon",
    "name": "Calming Serum : Green Tea + Panthenol",
    "category": "Sérums",
    "format": "60 ml",
    "ean": "8809968130918"
  },
  {
    "brand": "Beauty of Joseon",
    "name": "Comfort Protection Mineral Body Sun Lotion SPF 40",
    "category": "Solaires corps",
    "format": "150 ml",
    "ean": "8809968136019"
  },
  {
    "brand": "Beauty of Joseon",
    "name": "Dynasty Cream",
    "category": "Crèmes",
    "format": "50 ml",
    "ean": "8809525249565"
  },
  {
    "brand": "Beauty of Joseon",
    "name": "Dynasty Cream",
    "category": "Crèmes",
    "format": "100 ml",
    "ean": "8809954941498"
  },
  {
    "brand": "Beauty of Joseon",
    "name": "Ginseng Cleansing Oil",
    "category": "Nettoyants",
    "format": "210 ml",
    "ean": "8809968130130"
  },
  {
    "brand": "Beauty of Joseon",
    "name": "Ginseng Essence Water",
    "category": "Essences / lotions",
    "format": "150 ml",
    "ean": "8809738310960"
  },
  {
    "brand": "Beauty of Joseon",
    "name": "Ginseng Moist Sun Serum",
    "category": "Solaires",
    "format": "50 ml",
    "ean": "8809864752689"
  },
  {
    "brand": "Beauty of Joseon",
    "name": "Glow Deep Serum : Rice + Alpha-Arbutin",
    "category": "Sérums",
    "format": "30 ml",
    "ean": "8809738312728"
  },
  {
    "brand": "Beauty of Joseon",
    "name": "Glow Deep Serum : Rice + Alpha-Arbutin",
    "category": "Sérums",
    "format": "60 ml",
    "ean": "8809968130871"
  },
  {
    "brand": "Beauty of Joseon",
    "name": "Glow Replenishing Rice Milk",
    "category": "Lotions / toniques",
    "format": "150 ml",
    "ean": "8809968130239"
  },
  {
    "brand": "Beauty of Joseon",
    "name": "Glow Serum : Propolis + Niacinamide",
    "category": "Sérums",
    "format": "30 ml",
    "ean": "8809657114960"
  },
  {
    "brand": "Beauty of Joseon",
    "name": "Glow Serum : Propolis + Niacinamide",
    "category": "Sérums",
    "format": "60 ml",
    "ean": "8809968130895"
  },
  {
    "brand": "Beauty of Joseon",
    "name": "Green Plum Refreshing Cleanser",
    "category": "Nettoyants",
    "format": "100 ml",
    "ean": "8809738314678"
  },
  {
    "brand": "Beauty of Joseon",
    "name": "Green Plum Refreshing Cleanser",
    "category": "Nettoyants",
    "format": "200 ml",
    "ean": "8809968132172"
  },
  {
    "brand": "Beauty of Joseon",
    "name": "Green Plum Refreshing Toner : AHA + BHA",
    "category": "Lotions / toniques",
    "format": "150 ml",
    "ean": "8809968130123"
  },
  {
    "brand": "Beauty of Joseon",
    "name": "Ground Rice and Honey Glow Mask",
    "category": "Masques",
    "format": "150 ml",
    "ean": "8809968130246"
  },
  {
    "brand": "Beauty of Joseon",
    "name": "Hydra Shield Body Sun Lotion SPF 50+",
    "category": "Solaires corps",
    "format": "150 ml",
    "ean": "8809968136026"
  },
  {
    "brand": "Beauty of Joseon",
    "name": "Light On Serum : Centella + Vita C",
    "category": "Sérums",
    "format": "30 ml",
    "ean": "8809875906477"
  },
  {
    "brand": "Beauty of Joseon",
    "name": "Matte Sun Stick : Mugwort + Camelia",
    "category": "Solaires",
    "format": "18 g",
    "ean": "8809864766884"
  },
  {
    "brand": "Beauty of Joseon",
    "name": "Pore Firming Serum",
    "category": "Sérums",
    "format": "30 ml",
    "ean": "8809968133476"
  },
  {
    "brand": "Beauty of Joseon",
    "name": "Radiance Cleansing Balm",
    "category": "Nettoyants",
    "format": "100 ml",
    "ean": "8809606851663"
  },
  {
    "brand": "Beauty of Joseon",
    "name": "Red Bean Refreshing Pore Mask",
    "category": "Masques",
    "format": "140 ml",
    "ean": "8809738316986"
  },
  {
    "brand": "Beauty of Joseon",
    "name": "Red Bean Water Gel",
    "category": "Gels hydratants",
    "format": "100 ml",
    "ean": "8809738316993"
  },
  {
    "brand": "Beauty of Joseon",
    "name": "Relief Sun : Rice + Probiotics",
    "category": "Solaires",
    "format": "50 ml",
    "ean": "8809782555508"
  },
  {
    "brand": "Beauty of Joseon",
    "name": "Relief Sun Aqua-Fresh : Rice + B5",
    "category": "Solaires",
    "format": "50 ml",
    "ean": "8809968130277"
  },
  {
    "brand": "Beauty of Joseon",
    "name": "Revive Eye Serum : Ginseng + Retinal",
    "category": "Contour des yeux",
    "format": "30 ml",
    "ean": "8809738316146"
  },
  {
    "brand": "Beauty of Joseon",
    "name": "Revive Eye Serum : Ginseng + Retinal Set",
    "category": "Coffrets",
    "format": "30 ml x 2",
    "ean": "8809975190561"
  },
  {
    "brand": "Beauty of Joseon",
    "name": "Revive Firming Moisturizer",
    "category": "Crèmes",
    "format": "60 ml",
    "ean": "8809968133193"
  },
  {
    "brand": "Beauty of Joseon",
    "name": "Revive Ginseng Eye Patch 60 patches",
    "category": "Contour des yeux",
    "format": "93 g",
    "ean": "8809968132523"
  },
  {
    "brand": "Beauty of Joseon",
    "name": "Revive Serum : Ginseng + Snail Mucin",
    "category": "Sérums",
    "format": "30 ml",
    "ean": "8809738316139"
  },
  {
    "brand": "Beauty of Joseon",
    "name": "Revive Serum : Ginseng + Snail Mucin",
    "category": "Sérums",
    "format": "60 ml",
    "ean": "8809968130888"
  },
  {
    "brand": "Beauty of Joseon",
    "name": "Stay Fresh Tone-Up Sunscreen #Green",
    "category": "Solaires",
    "format": "50 ml",
    "ean": "8809968134763"
  },
  {
    "brand": "Beauty of Joseon",
    "name": "Stay Fresh Tone-Up Sunscreen #Purple",
    "category": "Solaires",
    "format": "50 ml",
    "ean": "8809968133933"
  },
  {
    "brand": "Biodance",
    "name": "Bio Collagen-Real Deep Mask",
    "category": "Masques hydrogel",
    "format": "1 masque",
    "ean": "8809937361718"
  },
  {
    "brand": "Biodance",
    "name": "Caviar PDRN Dual Gel Toner Pads",
    "category": "Toner pads",
    "format": "60 pads / 140 g",
    "ean": ""
  },
  {
    "brand": "Biodance",
    "name": "Caviar PDRN Eye Patches",
    "category": "Masques contour des yeux",
    "format": "30 paires",
    "ean": "8809891186631",
    "keepNameKey": true
  },
  {
    "brand": "Biodance",
    "name": "Caviar PDRN Jelly Serum Mist",
    "category": "Brumes",
    "format": "50 ml",
    "ean": ""
  },
  {
    "brand": "Biodance",
    "name": "Caviar PDRN Liposome Bubble Booster",
    "category": "Sérums",
    "format": "95 ml",
    "ean": ""
  },
  {
    "brand": "Biodance",
    "name": "Cera-nol Gel Toner Pads",
    "category": "Toner pads",
    "format": "60 pads / 140 g",
    "ean": ""
  },
  {
    "brand": "Biodance",
    "name": "Collagen Cleansing Oil",
    "category": "Nettoyants",
    "format": "200 ml",
    "ean": ""
  },
  {
    "brand": "Biodance",
    "name": "Collagen Gel Toner Pads",
    "category": "Toner pads",
    "format": "60 pads / 140 g",
    "ean": ""
  },
  {
    "brand": "Biodance",
    "name": "Collagen Peptide Eye Patches",
    "category": "Masques contour des yeux",
    "format": "30 paires",
    "ean": "8809891186655",
    "keepNameKey": true
  },
  {
    "brand": "Biodance",
    "name": "Collagen Peptide Jelly Serum Mist",
    "category": "Brumes",
    "format": "50 ml",
    "ean": "8809891186570",
    "keepNameKey": true
  },
  {
    "brand": "Biodance",
    "name": "Collagen Peptide Liposome Bubble Booster",
    "category": "Sérums",
    "format": "95 ml",
    "ean": "8809891187676",
    "keepNameKey": true
  },
  {
    "brand": "Biodance",
    "name": "First Synergy Toner",
    "category": "Toners",
    "format": "150 ml",
    "ean": ""
  },
  {
    "brand": "Biodance",
    "name": "Hydro Cera-nol Real Deep Mask",
    "category": "Masques hydrogel",
    "format": "1 masque",
    "ean": "8809937361725"
  },
  {
    "brand": "Biodance",
    "name": "Hydro Cera-nol Serum",
    "category": "Sérums",
    "format": "30 ml",
    "ean": "8809891185184",
    "keepNameKey": true
  },
  {
    "brand": "Biodance",
    "name": "Hydro Ceramide Cleansing Powder",
    "category": "Nettoyants",
    "format": "1 g x 30 ea",
    "ean": ""
  },
  {
    "brand": "Biodance",
    "name": "Micro Dual Serum Toner",
    "category": "Toners",
    "format": "150 ml",
    "ean": ""
  },
  {
    "brand": "Biodance",
    "name": "Pore Perfecting Collagen Peptide Cream",
    "category": "Crèmes",
    "format": "50 ml",
    "ean": "8809891184330",
    "keepNameKey": true
  },
  {
    "brand": "Biodance",
    "name": "Pore Perfecting Collagen Peptide Serum",
    "category": "Sérums",
    "format": "30 ml",
    "ean": "8809891184316",
    "keepNameKey": true
  },
  {
    "brand": "Biodance",
    "name": "Radiant Vita Niacinamide Cream",
    "category": "Crèmes",
    "format": "50 ml",
    "ean": "8809891185078",
    "keepNameKey": true
  },
  {
    "brand": "Biodance",
    "name": "Radiant Vita Niacinamide Real Deep Mask",
    "category": "Masques hydrogel",
    "format": "1 masque",
    "ean": "8809891184583"
  },
  {
    "brand": "Biodance",
    "name": "Radiant Vita Niacinamide Serum",
    "category": "Sérums",
    "format": "30 ml",
    "ean": "8809891185009",
    "keepNameKey": true
  },
  {
    "brand": "Biodance",
    "name": "Refreshing Sea Kelp Real Deep Mask",
    "category": "Masques hydrogel",
    "format": "1 masque",
    "ean": "8809891184569"
  },
  {
    "brand": "Biodance",
    "name": "Refreshing Sea Kelp Serum",
    "category": "Sérums",
    "format": "30 ml",
    "ean": "8809891185030",
    "keepNameKey": true
  },
  {
    "brand": "Biodance",
    "name": "Rejuvenating Caviar PDRN Capsule Cream",
    "category": "Crèmes",
    "format": "50 ml",
    "ean": ""
  },
  {
    "brand": "Biodance",
    "name": "Rejuvenating Caviar PDRN Real Deep Mask",
    "category": "Masques hydrogel",
    "format": "1 masque (34 g)",
    "ean": "8809891184606"
  },
  {
    "brand": "Biodance",
    "name": "Sea Kelp Gel Toner Pads",
    "category": "Toner pads",
    "format": "60 pads / 140 g",
    "ean": ""
  },
  {
    "brand": "Biodance",
    "name": "Skin Refining Mild PHA Toner",
    "category": "Toners",
    "format": "150 ml",
    "ean": ""
  },
  {
    "brand": "Biodance",
    "name": "Skin-Glow Essence Cream",
    "category": "Crèmes",
    "format": "50 ml",
    "ean": ""
  },
  {
    "brand": "Biodance",
    "name": "Vita Niacinamide Gel Toner Pads",
    "category": "Toner pads",
    "format": "60 pads / 140 g",
    "ean": ""
  },
  {
    "brand": "Dr. Althea",
    "name": "147 Barrier Cream",
    "category": "Crèmes",
    "format": "50 ml",
    "ean": "8809447256795"
  },
  {
    "brand": "Dr. Althea",
    "name": "15% Niacinamide Purity Serum",
    "category": "Sérums",
    "format": "30 ml",
    "ean": "8809447254609"
  },
  {
    "brand": "Dr. Althea",
    "name": "345 Relief Cream",
    "category": "Crèmes",
    "format": "50 ml",
    "ean": "8809447256221"
  },
  {
    "brand": "Dr. Althea",
    "name": "345 Relief Cream Mist",
    "category": "Brumes",
    "format": "100 ml",
    "ean": "8809447256115"
  },
  {
    "brand": "Dr. Althea",
    "name": "345 Relief Cream Mist",
    "category": "Brumes",
    "format": "60 ml",
    "ean": "8809447256122"
  },
  {
    "brand": "Dr. Althea",
    "name": "ABC Glow Whipped Serum",
    "category": "Sérums",
    "format": "100 ml",
    "ean": "8809447256238"
  },
  {
    "brand": "Dr. Althea",
    "name": "Aqua Glowing Sunscreen",
    "category": "Solaires",
    "format": "45 ml",
    "ean": "8809447255828"
  },
  {
    "brand": "Dr. Althea",
    "name": "Aqua Marine Deep Serum",
    "category": "Sérums",
    "format": "30 ml",
    "ean": "8809447256191"
  },
  {
    "brand": "Dr. Althea",
    "name": "Aqua Marine Watery Cream",
    "category": "Crèmes",
    "format": "50 ml",
    "ean": "8809447256085"
  },
  {
    "brand": "Dr. Althea",
    "name": "Cushion Veil Calming Mask",
    "category": "Masques",
    "format": "4 unités",
    "ean": "8809447255729"
  },
  {
    "brand": "Dr. Althea",
    "name": "Gentle Pore Vegan Cleansing Oil",
    "category": "Nettoyants",
    "format": "150 ml",
    "ean": "8809447255583"
  },
  {
    "brand": "Dr. Althea",
    "name": "Gentle Vitamin C Serum",
    "category": "Sérums",
    "format": "30 ml",
    "ean": "8809447255101"
  },
  {
    "brand": "Dr. Althea",
    "name": "Green Tea Fresh Sunscreen",
    "category": "Solaires",
    "format": "45 ml",
    "ean": "8809447255989"
  },
  {
    "brand": "Dr. Althea",
    "name": "Jelly Seal Dewy Mask",
    "category": "Masques",
    "format": "4 unités",
    "ean": "8809447255743"
  },
  {
    "brand": "Dr. Althea",
    "name": "Marine Anti-Blemish Mask",
    "category": "Masques",
    "format": "5 unités",
    "ean": "8809447251998"
  },
  {
    "brand": "Dr. Althea",
    "name": "Niathione Cream",
    "category": "Crèmes",
    "format": "30 ml",
    "ean": "8809447255040"
  },
  {
    "brand": "Dr. Althea",
    "name": "PDRN Reju 5000 Cream",
    "category": "Crèmes",
    "format": "20 g",
    "ean": "8809447256412"
  },
  {
    "brand": "Dr. Althea",
    "name": "Pore Refresh Grinding Cleansing Balm",
    "category": "Nettoyants",
    "format": "50 ml",
    "ean": "8809447255620"
  },
  {
    "brand": "Dr. Althea",
    "name": "Pure Retinol 0.15% Cream",
    "category": "Crèmes",
    "format": "20 g",
    "ean": "8809447257068"
  },
  {
    "brand": "Dr. Althea",
    "name": "Retinol Flat Iron Eye Roller",
    "category": "Contour des yeux",
    "format": "25 ml",
    "ean": "8809447256658"
  }
];
