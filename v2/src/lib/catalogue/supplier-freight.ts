import type { FreightGroup } from "./officine-cart";

// Seuil HT net en centimes, commun aux trois marques, y compris en commande monomarque.
const threshold = 25000;
export const amalfiFreight: FreightGroup = {
  name: "AMALFI",
  brands: ["beauty-of-joseon", "biodance", "dr-althea"],
  franco: { "1": threshold, "2": threshold, "3": threshold },
};
