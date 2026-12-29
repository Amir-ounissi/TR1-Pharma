type Place = {
  siret?: string;
  activite_principale?: string;
  etat_administratif?: string;
  statut_diffusion_etablissement?: string;
  liste_finess?: string[] | null;
  nom_commercial?: string;
  liste_enseignes?: string[];
  libelle_commune?: string;
  code_postal?: string;
  adresse?: string;
};

type ResponseData = {
  results?: {
    matching_etablissements?: Place[];
    siege?: Place;
    nom_complet?: string;
    nom_raison_sociale?: string;
  }[];
};

export function readOffice(data: ResponseData, siret: string) {
  if (!/^\d{14}$/.test(siret)) return null;
  for (const company of data.results ?? []) {
    const places = [...(company.matching_etablissements ?? []), company.siege];
    const place = places.find((entry) => entry?.siret === siret);
    if (!place || place.statut_diffusion_etablissement !== "O") continue;
    if (!["47.73Z", "47.73Y"].includes(place.activite_principale ?? "")) continue;
    if (!["A", "F"].includes(place.etat_administratif ?? "")) continue;

    const postalCode = place.code_postal || "";
    const address = place.adresse || "";
    const codes = (place.liste_finess ?? []).filter((code) => /^\d{9}$/.test(code));
    return {
      siret,
      legalName: company.nom_raison_sociale || company.nom_complet || "",
      tradeName: place.nom_commercial || place.liste_enseignes?.[0] || "",
      city: place.libelle_commune || "",
      postalCode,
      addressLine1: postalCode ? address.split(" " + postalCode + " ")[0] : address,
      finessCode: codes.length === 1 ? codes[0] : "",
      closed: place.etat_administratif === "F",
    };
  }
  return null;
}

export async function lookup(siret: string) {
  if (typeof siret !== "string" || !/^\d{14}$/.test(siret)) return null;
  const response = await fetch("https://recherche-entreprises.api.gouv.fr/search?q=" + siret, {
    headers: { Accept: "application/json", "User-Agent": "TR1-Pharma/1.0" },
    cache: "no-store",
    signal: AbortSignal.timeout(7000),
  });
  if (!response.ok) throw Error("Annuaire indisponible");
  return readOffice(await response.json(), siret);
}
