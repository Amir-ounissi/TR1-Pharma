import { test, expect } from "@playwright/test";

test("Catalogue sans tarif public, recherche EAN et fiche accessible du mobile au bureau", async ({ page }) => {
  // Les ressources distantes des marques ne participent pas aux tests de mise en page.
  await page.route("https://**/*", route => route.abort());
  await page.goto("/catalogue/decouvrir");
  const search = page.getByRole("searchbox", { name: "Recherche produit" });
  await expect(page.getByRole("heading", { name: "Les soins coréens en officine" })).toBeVisible();
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(search).toBeVisible();
    await expect(page.getByRole("link", { name: "Simuler une implantation" })).toHaveCount(0);
    await expect(page.locator('a[href$="#implantation"]')).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Biodance", exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    expect(await page.locator(".shop-tile h4").first().evaluate(h => parseFloat(getComputedStyle(h).fontSize))).toBeGreaterThanOrEqual(15);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Biodance", exact: true }).click();
  await search.fill("8809891184316");
  const match = page.getByRole("article");
  await expect(match).toHaveCount(1);
  await expect(match).toContainText("Pore Perfecting Collagen Peptide Serum");
  await expect(match).toContainText("EAN 8809891184316");
  await expect(page.locator("#contenu")).not.toContainText("€");
  await match.getByRole("link", { name: /Fiche produit/ }).click();
  await expect(page).toHaveURL(/biodance--pore-perfecting-collagen-peptide-serum--30-ml$/);
  await expect(page.getByRole("img", { name: "Code-barres EAN-13 8809891184316" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Copier le code EAN" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test("Une photo manquante bascule sur une autre vue du même masque dans la grille et sa fiche", async ({ page }) => {
  // Seul le deuxième visuel de ce masque est disponible pendant le test.
  await page.route("https://**/*", route => {
    const url = new URL(route.request().url());
    if (url.hostname === "www.janzbeautyshop.nl" && url.pathname.includes("BIODANCE-Hydro-Cera-Nol-Real-Deep-Mask")) {
      return route.fulfill({
        contentType: "image/svg+xml",
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="skyblue"/></svg>',
      });
    }
    return route.abort();
  });
  await page.goto("/catalogue/decouvrir");
  const tile = page.getByRole("article").filter({ hasText: "Hydro Cera-nol Real Deep Mask" });
  await tile.scrollIntoViewIfNeeded();
  await expect(tile).toContainText("EAN 8809937361725");
  await expect(tile.locator("img")).toHaveAttribute("src", /BIODANCE-Hydro-Cera-Nol-Real-Deep-Mask/);
  await expect.poll(() => tile.locator("img").evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await tile.getByRole("link", { name: /Fiche produit/ }).click();
  await expect(page).toHaveURL(/fiche\/8809937361725$/);
  const photo = page.getByRole("img", { name: /Hydro Cera-nol Real Deep Mask.*photo/ });
  await expect(photo).toHaveAttribute("src", /BIODANCE-Hydro-Cera-Nol-Real-Deep-Mask/);
  await expect(page.getByRole("button", { name: /Agrandir la photo/ })).toBeVisible();
  await expect(page.getByRole("img", { name: "Code-barres EAN-13 8809937361725" })).toBeVisible();
});
