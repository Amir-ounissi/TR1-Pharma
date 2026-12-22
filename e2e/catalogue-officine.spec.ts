import { test, expect } from "@playwright/test";

const pro = "https://pro.tr1pharma.com";

test("Une seule entrée publique, de l'ancien catalogue à TR1 Pro", async ({ page }) => {
  // Le serveur distant ne reçoit ni la requête du test ni ses paramètres.
  await page.route(pro + "/**", route => route.fulfill({ contentType: "text/html", body: "<main id='marques'></main>" }));
  for (const [source, target] of [
    ["/catalogue", "/vitrine#marques"],
    ["/catalogue/decouvrir", "/vitrine#marques"],
    ["/vitrine", "/vitrine#marques"],
    ["/catalogue/connexion", "/catalogue/connexion"],
    ["/catalogue/demander-acces", "/catalogue/demander-acces"],
  ]) {
    await page.goto(source + "?origine=ancien&retour=exemple");
    await expect(page).toHaveURL(pro + target);
  }
});

test("Les anciennes fiches par intitulé et EAN rejoignent la même référence publique", async ({ page }) => {
  await page.route(pro + "/**", route => route.fulfill({ contentType: "text/html", body: "<main></main>" }));
  for (const [source, target] of [
    ["biodance--pore-perfecting-collagen-peptide-serum--30-ml", "db32c0f4-c09f-4b10-b4fe-05b037633c31"],
    ["8809891184316", "db32c0f4-c09f-4b10-b4fe-05b037633c31"],
    ["8809937361725", "973996aa-7a8b-493a-9669-1b1676278c11"],
  ]) {
    await page.goto("/catalogue/decouvrir/fiche/" + source + "?retour=exemple");
    await expect(page).toHaveURL(pro + "/vitrine/brands/biodance/produits/" + target);
  }
});

test("Un lien privé invalide reste sur le site d’origine et ne donne aucun tarif", async ({ page }) => {
  const calls: string[] = [];
  await page.route(pro + "/**", route => { calls.push(route.request().url()); return route.abort(); });
  await page.goto("/catalogue/acces/invalide");
  await expect(page).toHaveURL(/\/catalogue\/acces-invalide$/);
  await expect(page.getByRole("heading", { name: /plus disponible/ })).toBeVisible();
  await expect(page.locator("#contenu")).not.toContainText("€");
  await expect(page.getByRole("link", { name: "Simuler une implantation" })).toHaveCount(0);
  expect(calls).toEqual([]);
  await page.goto("/catalogue/connexion?compte=historique");
  await expect(page.getByRole("heading", { name: "Connexion professionnelle" })).toBeVisible();
  await expect(page.locator("#contenu")).not.toContainText("€");
});
