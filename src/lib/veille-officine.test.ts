import { afterEach, describe, expect, it, vi } from "vitest";
import { lookup, readOffice } from "./veille-officine";

const siret = "12345678901234";
const place = {
  siret, activite_principale: "47.73Z", etat_administratif: "A", statut_diffusion_etablissement: "O",
  adresse: "10 RUE DE TEST 06000 NICE", code_postal: "06000", libelle_commune: "NICE",
  liste_finess: ["012345678"],
};
function fixture(overrides = {}) {
  return { results: [{
    nom_raison_sociale: "OFFICINE EXEMPLE",
    siege: { ...place, siret: "12345678901235", libelle_commune: "PARIS" },
    matching_etablissements: [{ ...place, ...overrides }],
  }] };
}

describe("Annuaire des officines", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("choisit le SIRET exact et préserve le zéro initial du FINESS", () => {
    expect(readOffice(fixture(), siret)).toMatchObject({
      legalName: "OFFICINE EXEMPLE", city: "NICE", addressLine1: "10 RUE DE TEST",
      finessCode: "012345678", postalCode: "06000", closed: false,
    });
    expect(readOffice(fixture(), "12345678901236")).toBeNull();
  });

  it("ne choisit pas arbitrairement un FINESS et signale une fermeture", () => {
    expect(readOffice(fixture({ liste_finess: ["012345678", "123456789"], etat_administratif: "F" }), siret))
      .toMatchObject({ closed: true, finessCode: "" });
  });

  it.each(["P", "N", ""])("exclut les établissements sans diffusion publique explicite (%s)", (status) => {
    expect(readOffice(fixture({ statut_diffusion_etablissement: status }), siret)).toBeNull();
  });

  it("écarte une activité non officinale", () => {
    expect(readOffice(fixture({ activite_principale: "01.10A" }), siret)).toBeNull();
  });

  it("ne transmet que le SIRET et distingue une panne d’un résultat vide", async () => {
    const request = vi.fn().mockResolvedValueOnce(Response.json(fixture())).mockResolvedValueOnce(new Response("", { status: 429 }));
    vi.stubGlobal("fetch", request);
    expect(await lookup("invalide")).toBeNull();
    expect(request).not.toHaveBeenCalled();
    expect(await lookup(siret)).toMatchObject({ siret });
    expect(request.mock.calls[0][0]).toBe("https://recherche-entreprises.api.gouv.fr/search?q=" + siret);
    await expect(lookup(siret)).rejects.toThrow("Annuaire indisponible");
  });
});
