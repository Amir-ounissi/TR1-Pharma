import { describe, expect, it } from "vitest";
import { findPublicProduct, publicCatalogueProducts, publicProductImages, publicProductKey } from "./catalogue-products";
import { withPharmacyProductVisuals } from "./catalogue-private-product-visuals";
import { isValidEan13 } from "./ean13";
import type { CatalogProduct } from "./private-catalogue";

const biodance = publicCatalogueProducts.filter(p => p.brand === "Biodance");
const enriched = biodance.filter(p => p.keepNameKey);

describe("Référencement Biodance", () => {
  it("conserve le code, la fiche et les photos d'origine pour chaque produit enrichi", () => {
    expect(enriched).toHaveLength(10);
    for (const p of enriched) {
      expect(isValidEan13(p.ean)).toBe(true);
      expect(publicCatalogueProducts.filter(other => other.ean === p.ean)).toHaveLength(1);
      const old = { ...p, ean: "", keepNameKey: false };
      const key = publicProductKey(old);
      expect(findPublicProduct(key)).toBe(p);
      expect(publicProductImages(p).length).toBeGreaterThan(0);
      expect(publicProductImages(p)).toEqual(publicProductImages(old));
      const card = withPharmacyProductVisuals(
        { name: p.name, ean: p.ean, image_url: null } as CatalogProduct,
        { name: p.brand, slug: "biodance" },
      );
      expect(card.product_detail_href).toBe("/catalogue/marques/biodance/fiche/" + key);
      expect(card.ean).toBe(p.ean);
      expect(card.image_url).toBeTruthy();
    }
  });

  it("distingue sérum et crème, conserve le lien historique et exclut le format douteux", () => {
    expect(findPublicProduct("biodance--pore-perfecting-collagen-peptide-serum--30-ml")?.ean).toBe("8809891184316");
    expect(findPublicProduct("biodance--pore-perfecting-collagen-peptide-cream--50-ml")?.ean).toBe("8809891184330");
    expect(findPublicProduct("8809937361718")?.name).toBe("Bio Collagen-Real Deep Mask");
    expect(biodance.some(p => p.name === "Caviar PDRN Dual Gel Toner Pads")).toBe(false);
  });
});
