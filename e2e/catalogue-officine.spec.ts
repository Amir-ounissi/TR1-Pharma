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
    await expect(page.getByRole("link", { name: "Simuler une implantation" })).toBeVisible();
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
