import { describe, expect, it } from "vitest";
import { publicCatalogueProducts, publicProductKey } from "./catalogue-products";
import { PRO_BRANDS, PRO_CATALOGUE, proProductUrl } from "./catalogue-pro";

describe("Catalogue TR1 Pro", () => {
  it("retrouve chaque fiche historique, sans collision ni paramètre privé", () => {
    const targets = new Set<string>();
    for (const product of publicCatalogueProducts) {
      const url = proProductUrl(publicProductKey(product));
      const slug = product.brand.toLowerCase().replace(/\./g, "").replace(/ /g, "-");
      expect(url).toBeDefined();
      expect(url?.startsWith(PRO_CATALOGUE + "/brands/" + slug + "/produits/")).toBe(true);
      expect(url).toMatch(/\/produits\/[0-9a-f-]{36}$/);
      if (product.ean) expect(proProductUrl(product.ean)).toBe(url);
      targets.add(url!);
    }
    expect(targets.size).toBe(publicCatalogueProducts.length);
    expect(targets.size).toBe(89);
    expect(PRO_BRANDS).toBe("https://pro.tr1pharma.com/vitrine#marques");
  });

  it("refuse toute destination extérieure à la table de correspondance", () => {
    for (const ref of ["", "inconnu", "__proto__", "constructor", "//example.org", "8809891184316?token=prive"]) {
      expect(proProductUrl(ref)).toBeUndefined();
    }
  });
});
