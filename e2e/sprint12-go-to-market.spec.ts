import { mkdirSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { adminClient } from "./test-helpers";

test.describe.configure({ mode: "serial" });

const artifacts = "artifacts/sprint12";
const runId = Date.now();
const leadEmail = `pilot-${runId}@nova-sante.test`;
const pharmacyLeadEmail = `pharmacy-${runId}@officine.test`;

test.beforeAll(() => mkdirSync(artifacts, { recursive: true }));

test("landing respecte la charte TR1 officielle (logo, couleurs et CTA)", async ({ page }) => {
  await page.goto("/");

  const tokens = await page.evaluate(() => {
    const root = getComputedStyle(document.documentElement);
    return {
      navy: root.getPropertyValue("--tr1-navy").trim(),
      ivory: root.getPropertyValue("--tr1-ivory").trim(),
      orange: root.getPropertyValue("--tr1-orange").trim(),
    };
  });
  expect(tokens).toEqual({
    navy: "#0e1d31",
    ivory: "#f4f0e7",
    orange: "#ea7015",
  });

  const logoPaths = page.locator('header svg[aria-label="TR1 Pharma"] path');
  await expect(logoPaths).toHaveCount(2);
  await expect(logoPaths.first()).toHaveAttribute("fill", "#121e31");
  await expect(logoPaths.last()).toHaveAttribute("fill", "#ea6820");
  await expect(page.locator("main").getByRole("link", { name: "Échanger pour mon officine" })).toHaveCSS("background-color", "rgb(234, 112, 21)");
  await expect(page.locator("header")).toHaveCSS("background-color", "rgb(255, 255, 255)");
});


test("landing desktop, parcours marque/pharmacie et capture des leads", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: /Du premier référencement aux ventes au comptoir, un partenaire qui reste/ })).toBeVisible();
  await expect(page.locator("header nav").getByRole("link", { name: "Vous êtes une marque ?" }).first()).toBeVisible();
  await expect(page.locator("main").getByRole("link", { name: "Échanger pour mon officine" })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Développez votre marque en officine/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Du choix de la gamme au réassort/ })).toBeVisible();
  await expect(page.locator("main > section").nth(1)).toHaveAttribute("id", "pharmacies");
  await expect(page.getByRole("heading", { name: /Qui intervient dans votre officine après le référencement/ })).toBeVisible();
  await expect(page.locator("#amir")).toContainText("votre interlocuteur en officine");
  await expect(page.getByRole("link", { name: "Découvrir mon parcours sur LinkedIn", exact: true })).toHaveAttribute("href", "https://fr.linkedin.com/in/amirounissi");
  await expect(page.locator("figure").getByText("En PACA, dans le Gard et l’Hérault.")).toBeVisible();
  await expect(page.locator("figure li")).toHaveCount(8);
  await expect(page.getByRole("heading", { name: "Suivre les ventes et les réassorts", exact: true })).toBeVisible();
  await expect(page.locator("main img")).toHaveCount(0);
  await expect(page.locator("#contact-pharmacie")).toBeVisible();
  await expect(page.locator("#contact-marque")).toBeHidden();
  await page.locator('label[for="audience-brand"]').click();
  await expect(page.getByRole("radio", { name: "Une marque ou un laboratoire" })).toBeChecked();
  await expect(page.getByRole("heading", { name: /Parlons de votre développement en pharmacie/ })).toBeVisible();
  await expect(page.locator("#contact-pharmacie")).toBeHidden();
  await page.screenshot({ path: `${artifacts}/landing-desktop.png`, fullPage: true });

  await page.locator("header nav").getByRole("link", { name: "Vous êtes une marque ?" }).first().click();
  await expect(page).toHaveURL(/\/marques$/);
  await expect(page.getByRole("heading", { level: 1, name: /Comment lancer ma gamme en pharmacie/ })).toBeVisible();
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://www.tr1pharma.com/marques");
  await page.getByRole("link", { name: "Parler de mon implantation", exact: true }).click();
  await expect(page).toHaveURL(/\/marques#contact-marque$/);
  await expect(page.locator("#contact-marque")).toBeInViewport();

  const brandForm = page.locator("#contact-marque");
  await expect(brandForm.getByLabel("Nom et prénom")).toHaveAttribute("required", "");
  await brandForm.getByLabel("Nom et prénom").fill("Marie Martin");
  await brandForm.getByLabel("Email professionnel").fill(leadEmail.toUpperCase());
  await brandForm.getByLabel("Marque ou laboratoire").fill("Nova Santé");
  await expect(brandForm.getByLabel("Site web")).not.toHaveAttribute("required");
  await brandForm.getByLabel("Site web").fill("https://nova-sante.test");
  await brandForm.getByLabel("Votre besoin").fill("Développer notre distribution");
  await brandForm.getByRole("button", { name: "Échanger sur mon développement" }).click();
  await expect(page).toHaveURL(/\/merci$/);
  await expect(page.getByRole("heading", { name: "Votre demande a bien été envoyée." })).toBeVisible();

  await page.goto("/");
  await page.locator("main").getByRole("link", { name: "Échanger pour mon officine" }).click();
  await expect(page).toHaveURL(/#contact-pharmacie$/);
  const pharmacyForm = page.locator("#contact-pharmacie");
  await pharmacyForm.getByLabel("Nom et prénom").fill("Claire Dupont");
  await pharmacyForm.getByLabel("Email professionnel").fill(pharmacyLeadEmail.toUpperCase());
  await pharmacyForm.getByLabel("Nom de la pharmacie").fill("Pharmacie du Centre");
  await pharmacyForm.getByLabel("Ville ou code postal").fill("13800");
  await pharmacyForm.getByLabel("Votre besoin").fill("Former notre équipe");
  await pharmacyForm.getByRole("button", { name: "Être recontacté" }).click();
  await expect(page).toHaveURL(/\/merci$/);
  await page.screenshot({ path: `${artifacts}/thank-you-desktop.png`, fullPage: true });

  const { data: leads, error } = await adminClient()
    .from("commercial_leads")
    .select("professional_email,status,source,internal_notes")
    .in("professional_email", [leadEmail, pharmacyLeadEmail])
    .order("professional_email");
  expect(error).toBeNull();
  expect(leads).toEqual([
    { professional_email: pharmacyLeadEmail, status: "new", source: "website_pharmacy", internal_notes: "Demande via le site\nVille ou code postal : 13800\nBesoin exprimé : Former notre équipe" },
    { professional_email: leadEmail, status: "new", source: "website_brand", internal_notes: "Demande via le site\nSite web : https://nova-sante.test\nBesoin exprimé : Développer notre distribution" },
  ]);
});
test("landing : étapes de l’accompagnement accessibles au clic et au clavier", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Voir comment on vous accompagne" }).click();
  await expect(page).toHaveURL(/#pharmacies$/);
  const journey = page.getByRole("tablist", { name: "Étapes de l’accompagnement officine" });
  await expect(journey.getByRole("tab", { name: "Choisir" })).toHaveAttribute("aria-selected", "true");
  await journey.getByRole("tab", { name: "Animer" }).click();
  await expect(page.getByRole("tabpanel", { name: "Animer" })).toContainText("une animation");
  await journey.getByRole("tab", { name: "Animer" }).press("ArrowRight");
  await expect(journey.getByRole("tab", { name: "Suivre" })).toBeFocused();
  await expect(page.getByRole("tabpanel", { name: "Suivre" })).toContainText("Réassortir sur ce qui se vend.");
  await expect(page.getByRole("tabpanel", { name: "Choisir" })).toBeHidden();
});

test("landing mobile reste lisible et sans débordement", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: /Du premier référencement aux ventes au comptoir, un partenaire qui reste/ })).toBeVisible();
  await expect(page.locator("header").getByRole("link", { name: "Mon officine", exact: true })).toBeVisible();
  await expect(page.locator("main").getByRole("link", { name: "Échanger pour mon officine" })).toBeVisible();
  await expect(page.locator("#amir")).toBeVisible();
  await expect(page.locator("#contact-marque")).toBeHidden();
  await expect(page.locator("figure").getByText("En PACA, dans le Gard et l’Hérault.")).toBeVisible();
  await expect(page.getByRole("heading", { name: /Qui intervient dans votre officine après le référencement/ })).toBeVisible();
  await page.locator("main").getByRole("link", { name: "Échanger pour mon officine" }).click();
  await expect(page).toHaveURL(/#contact-pharmacie$/);
  await expect(page.locator("#contact-pharmacie")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
  await page.screenshot({ path: `${artifacts}/landing-mobile.png`, fullPage: true });
});


test("landing : menu mobile accessible et balisage SEO cohérent", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");

  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://www.tr1pharma.com/");
  await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute("content", "fr_FR");
  const schemaContent = await page.locator('script[type="application/ld+json"]').textContent();
  expect(schemaContent).not.toBeNull();
  const schema = JSON.parse(schemaContent ?? "{}") as { name?: string; areaServed?: unknown[] };
  expect(schema.name).toBe("TR1 PHARMA");
  expect(schema.areaServed).toHaveLength(3);

  const details = page.locator("header details");
  await details.locator("summary").click();
  await expect(details).toHaveAttribute("open", "");
  await details.getByRole("link", { name: "Notre accompagnement" }).click();
  await expect(details).not.toHaveAttribute("open", "");
  await expect(page.locator("#pharmacies")).toBeInViewport();

  await details.locator("summary").click();
  await expect(details).toHaveAttribute("open", "");
  await details.locator("summary").press("Escape");
  await expect(details).not.toHaveAttribute("open", "");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
});

test("l’entrée marques sur mobile mène au formulaire marque sans changer l’accès officine", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByText("Menu", { exact: true }).click();
  await page.getByRole("navigation", { name: "Navigation mobile" }).getByRole("link", { name: "Vous êtes une marque ?" }).click();
  await expect(page).toHaveURL(/\/marques$/);
  await expect(page.locator("header details")).not.toHaveAttribute("open", "");
  await expect(page.getByRole("heading", { level: 1, name: /Comment lancer ma gamme en pharmacie/ })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
  await page.getByRole("link", { name: "Parler de mon implantation", exact: true }).click();
  await expect(page).toHaveURL(/\/marques#contact-marque$/);
  await expect(page.locator("#contact-marque").getByLabel("Marque ou laboratoire")).toBeVisible();
  await expect(page.locator('input[name="leadAudience"]')).toHaveValue("brand");

  await page.getByRole("link", { name: "Mon officine", exact: true }).click();
  await expect(page).toHaveURL(/\/#contact-pharmacie$/);
  await expect(page.locator("#contact-pharmacie").getByLabel("Nom de la pharmacie")).toBeVisible();
});
