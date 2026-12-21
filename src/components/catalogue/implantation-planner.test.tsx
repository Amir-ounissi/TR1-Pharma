import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ImplantationPlanner } from "./implantation-planner";
import type { PharmacyProductWithVisuals } from "@/lib/catalogue-private-product-visuals";

describe("Étude d’implantation côté officine", () => {
  it("affiche les quantités, le budget et la marge des seules références accessibles", () => {
    const products: PharmacyProductWithVisuals[] = ["8809937361718", "8809937361725"].map((ean, i) => ({
      id: ean, ean, sku: "test-" + i, name: "Masque " + i, brand_id: "demo", brand_name: "Biodance",
      brand_slug: "biodance", format: "1 masque", description: "", category: "Masques",
      image_url: null, product_detail_href: null, vat_rate: 20, min_quantity: 1, quantity_step: 1,
      pricing: { mode: "contractual", tiers: [{ min_quantity: 1, price_ht: 5 }] },
    }));
    const html = renderToStaticMarkup(<ImplantationPlanner products={products} groups={[]}
      cart={{}} apply={() => undefined} pending={false} />);
    expect(html).toContain("12 unités");
    expect(html).toContain("60,00");
    expect(html).toContain("Marge si tout est vendu");
    expect(html).toContain("8809937361718");
    expect(html).not.toContain("Beauty of Joseon");
  });
});
