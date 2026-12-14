import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { setTimeout as sleep } from "node:timers/promises";

export const PROD = Object.freeze({
  url: "https://www.tr1pharma.com",
  supabase: "zhifmehctuflwfexlvkz",
  project: "prj_KziP4kPjCBHDULmFuvGSLFOzDtVh",
  team: "team_WhI0GBrg7UZgZpDsvTwUGZ8V",
});

const SHA = /^[a-f0-9]{40}$/;
const DEPLOYMENT = /^dpl_[A-Za-z0-9]+$/;
const baselines = new Set(["staging", "production"]);
const pageFiles = new Set([
  "src/app/(public)/page.tsx", "src/app/(public)/layout.tsx",
  "src/app/(public)/landing-editorial.module.css", "src/app/(public)/pharmacy-journey.tsx",
  "src/components/marketing/mobile-public-nav.tsx",
  "src/app/(public)/marques/page.tsx", "src/app/(public)/marques/marques.module.css",
  "src/app/robots.ts", "src/app/sitemap.ts",
  "e2e/sprint12-go-to-market.spec.ts", ".ops/production-release-request",
  "package.json", "package-lock.json",
]);

/** Accept only already-merged release tooling, byte for byte, when it is present in the application SHA. */
const releaseToolingBaseline = "3792fe0e651bb2caacb324035057905d41ddfea4";
const releaseToolingFiles = new Set([
  ".github/workflows/release-vitrine.yml",
  ".ops/vitrine-release.json",
  "docs/runbooks/release-vitrine.md",
  "scripts/release-vitrine.mjs",
  "scripts/release-vitrine.test.mjs",
]);

function expect(ok, error) {
  if (!ok) throw new Error(error);
}

function git(cwd, args) {
  return execFileSync("git", args, { cwd, encoding: "utf8", maxBuffer: 8 * 1024 * 1024 });
}

export function parseChanges(raw, acceptsReleaseTooling = () => false) {
  if (raw === "") return [];
  const tokens = raw.split("\0");
  expect(tokens.pop() === "" && tokens.length % 2 === 0, "Diff Git illisible.");
  const pairs = [];
  for (let i = 0; i < tokens.length; i += 2) {
    const [status, path] = tokens.slice(i, i + 2);
    expect(["M", "A"].includes(status), "Modification de type non autorisé.");
    expect(pageFiles.has(path) || acceptsReleaseTooling(path), "Fichier hors périmètre vitrine : " + path);
    pairs.push([status, path]);
  }
  expect(pairs.length === new Set(pairs.map((entry) => entry[1])).size, "Diff avec un fichier en double.");
  return pairs;
}

export function gate({ manifest, repository, target, gitRef = "refs/remotes/origin/main" }) {
  expect(SHA.test(target) && target === manifest.target, "SHA de publication non approuvé dans le manifeste.");
  expect(SHA.test(manifest.base) && manifest.base !== target, "Base de production non approuvée.");
  expect(DEPLOYMENT.test(manifest.previousDeployment), "Ancien déploiement non approuvé.");
  expect(baselines.has(manifest.baselineHealth?.appEnv), "Preuve de départ non reconnue.");
  if (manifest.baselineHealth.releaseSha !== null) {
    expect(manifest.baselineHealth.releaseSha === manifest.base, "Empreinte applicative de départ divergente.");
  }
  // Aucun changement de backend, catalogue, configuration du runtime ou migration n’est admissible.
  git(repository, ["merge-base", "--is-ancestor", manifest.base, target]);
  git(repository, ["merge-base", "--is-ancestor", target, gitRef]);
  const entries = parseChanges(git(repository, ["diff", "--name-status", "--no-renames", "-z", manifest.base, target, "--"]), (path) => {
    if (!releaseToolingFiles.has(path)) return false;
    const known = git(repository, ["ls-tree", "-z", releaseToolingBaseline, "--", path]);
    return known !== "" && known === git(repository, ["ls-tree", "-z", target, "--", path]);
  });
  expect(entries.length > 0 && entries.length === Object.keys(manifest.files).length, "Périmètre du manifeste différent du diff.");
  for (const [status, path] of entries) {
    const approved = Object.hasOwn(manifest.files, path) && manifest.files[path];
    expect(approved && status === approved.status && SHA.test(approved.blob), "Changement non approuvé : " + path);
    const tree = git(repository, ["ls-tree", "-z", target, "--", path]);
    expect(tree === "100644 blob " + approved.blob + "\t" + path + "\0", "Mode ou contenu non approuvé : " + path);
  }
  return entries;
}

export function checkConfirmation(mode, confirmation) {
  expect((mode === "prepare" && confirmation === "PREPARER_VITRINE") ||
    (mode === "publish" && confirmation === "PUBLIER_VITRINE"), "Mode ou confirmation explicite incorrect.");
}

export function readDatabaseUrl(raw) {
  let url;
  try { url = new URL(raw); } catch { throw new Error("URL Postgres de production absente ou invalide."); }
  expect(url.protocol === "postgresql:" || url.protocol === "postgres:", "Protocole Postgres requis.");
  const ref = PROD.supabase;
  const direct = url.hostname === "db." + ref + ".supabase.co" && decodeURIComponent(url.username) === "postgres";
  const pool = /^[a-z0-9-]+\.pooler\.supabase\.com$/.test(url.hostname) &&
    decodeURIComponent(url.username) === "postgres." + ref;
  expect((direct || pool) && (!url.port || url.port === "5432") &&
    Boolean(url.password) && url.pathname === "/postgres" && !url.hash, "Connexion Postgres hors du projet de production attendu.");
  expect([...url.searchParams.keys()].every((key) => key === "sslmode"), "Options de connexion Postgres inattendues.");
  const ssl = url.searchParams.get("sslmode") ?? "require";
  expect(["require", "verify-ca", "verify-full"].includes(ssl), "TLS est obligatoire.");
  url.searchParams.set("sslmode", ssl);
  return url.href;
}

export function compareLedger(expected, rawRemote) {
  const versions = rawRemote.trim().split(/\r?\n/).map((line) => line.trim());
  expect(expected.length > 0 && expected.length === new Set(expected).size &&
    expected.every((version) => /^\d{14}$/.test(version)), "Historique Git vide ou invalide.");
  expect(versions.length === expected.length && versions.every((version, index) => version === expected[index]),
    "Historique des migrations différent en production. Utiliser le circuit complet.");
}

export function ledgerConnection(raw) {
  const url = new URL(readDatabaseUrl(raw));
  const username = decodeURIComponent(url.username);
  const password = decodeURIComponent(url.password);
  expect(password.length > 0 && !/[\r\n\0]/.test(password), "Mot de passe Postgres de format inattendu.");
  const env = {
    PGHOST: url.hostname, PGPORT: url.port || "5432", PGDATABASE: "postgres",
    PGUSER: username, PGSSLMODE: url.searchParams.get("sslmode"),
    PGCONNECT_TIMEOUT: "12", PGOPTIONS: "-c default_transaction_read_only=on -c statement_timeout=10000",
  };
  const entry = [env.PGHOST, env.PGPORT, env.PGDATABASE, username, password]
    .map((field) => field.replace(/[\\:]/g, "\\$&")).join(":") + "\n";
  return { env, entry };
}

function ledgerFailure({ error, signal, stderr }) {
  if (error?.code === "ETIMEDOUT" || /timeout expired|connection timed out/i.test(stderr ?? "")) return "délai de connexion dépassé";
  if (error?.code === "ENOENT") return "client Postgres introuvable";
  if (signal) return "client Postgres interrompu";
  if (/password authentication failed|no password supplied|authentication failed/i.test(stderr ?? "")) return "authentification refusée";
  if (/certificate verify failed|SSL error|root certificate/i.test(stderr ?? "")) return "vérification TLS refusée";
  if (/could not translate host name|network is unreachable|no route to host|connection refused/i.test(stderr ?? "")) return "serveur Postgres inaccessible";
  if (/permission denied|does not exist/i.test(stderr ?? "")) return "historique Postgres inaccessible";
  return "échec du client Postgres";
}

function verifyLedger(repository) {
  const versions = readdirSync(resolve(repository, "supabase/migrations"))
    .filter((name) => /^\d{14}_.+\.sql$/.test(name)).map((name) => name.slice(0, 14)).sort();
  const connection = ledgerConnection(process.env.PRODUCTION_DATABASE_URL);
  const work = mkdtempSync(resolve(tmpdir(), "tr1-ledger-"));
  const passfile = resolve(work, "pgpass");
  try {
    writeFileSync(passfile, connection.entry, { mode: 0o600, flag: "wx" });
    const remote = spawnSync("psql", [
      "--no-psqlrc", "--no-password", "--quiet", "--tuples-only", "--no-align", "--set=ON_ERROR_STOP=1",
      "--command", "BEGIN READ ONLY; SELECT version FROM supabase_migrations.schema_migrations ORDER BY version; ROLLBACK;",
    ], {
      encoding: "utf8", timeout: 25_000,
      env: { PATH: process.env.PATH, ...connection.env, PGPASSFILE: passfile },
    });
    // Les erreurs du client ne sont pas recopiées : elles peuvent identifier la connexion.
    expect(remote.status === 0, "Lecture seule de l’historique Supabase indisponible (" + ledgerFailure(remote) + ").");
    compareLedger(versions, remote.stdout);
    console.log("Historique Git = production (" + versions.length + " migrations, lecture seule).");
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

export function parseCandidate(raw) {
  let url;
  try { url = new URL(raw); } catch { throw new Error("URL Vercel candidate invalide."); }
  expect(url.origin === raw && url.protocol === "https:" &&
    /^tr-1-pharma-[a-z0-9-]+\.vercel\.app$/.test(url.hostname), "Origine Vercel hors périmètre.");
  return url;
}

export function checkDeployment(deployment, { id, host, baselineSha } = {}) {
  expect(deployment && DEPLOYMENT.test(deployment.id) &&
    (deployment.projectId ?? deployment.project?.id) === PROD.project &&
    deployment.target === "production" && deployment.readyState === "READY", "Déploiement Vercel inattendu ou non prêt.");
  if (id) expect(deployment.id === id, "Le domaine ne pointe plus vers le déploiement attendu.");
  if (host) expect(deployment.url === host, "Le domaine candidat diverge de l’API Vercel.");
  if (baselineSha) expect((deployment.gitSource?.sha ?? deployment.meta?.githubCommitSha) === baselineSha,
    "Empreinte Git de production initiale inattendue.");
  return deployment.id;
}

export function checkHealth(response, { appEnv, releaseSha }) {
  expect(response?.ok === true && response.service === "tr1-pharma" && response.supabaseProjectRef === PROD.supabase &&
    response.appEnv === appEnv && response.releaseSha === releaseSha, "Identité applicative ou base de production inattendue.");
}

export function checkHome(html) {
  for (const expected of [
    "Du premier référencement aux ventes au comptoir,",
    "un partenaire qui reste.", 'href="#contact-pharmacie"', 'id="contact-pharmacie"',
    'id="contact-marque"', 'value="pharmacy"', 'value="brand"',
  ]) expect(html.includes(expected), "Page vitrine incomplète : " + expected);
}

async function get(url, headers = {}, fetchImpl = fetch) {
  return fetchImpl(url, {
    method: "GET", headers: { "cache-control": "no-cache", ...headers },
    redirect: "manual", signal: AbortSignal.timeout(20_000),
  });
}

async function getJson(url, headers = {}, fetchImpl = fetch) {
  const response = await get(url, headers, fetchImpl);
  expect(response.status === 200, "Service indisponible (" + response.status + ").");
  return response.json();
}

function vercelHeaders() {
  const token = process.env.VERCEL_TOKEN;
  expect(token, "Secret Vercel indisponible.");
  return { authorization: "Bearer " + token };
}

async function deploymentFor(host) {
  return getJson("https://api.vercel.com/v13/deployments/" + encodeURIComponent(host) + "?teamId=" + PROD.team + "&withGitRepoInfo=true", vercelHeaders());
}

async function checkLiveBaseline(manifest) {
  const deployment = await deploymentFor(new URL(PROD.url).hostname);
  checkDeployment(deployment, { id: manifest.previousDeployment, baselineSha: manifest.base });
  const health = await getJson(PROD.url + "/api/release-health");
  // Exception étroite : identité observée pour le seul ancien déploiement et l’ancien SHA épinglés.
  checkHealth(health, manifest.baselineHealth);
  const project = await getJson("https://api.vercel.com/v9/projects/" + PROD.project + "?teamId=" + PROD.team, vercelHeaders());
  expect(project?.id === PROD.project &&
    ["all", "all_except_custom_domains"].includes(project.ssoProtection?.deploymentType), "La protection des URL candidates n’est pas active.");
  console.log("Déploiement de départ, projet Supabase et protection Vercel vérifiés.");
}

export async function verifyHtml(origin, headers = {}, fetchImpl = fetch) {
  const home = await get(new URL("/", origin), headers, fetchImpl);
  expect(home.status === 200, "Accueil indisponible.");
  checkHome(await home.text());
  for (const route of ["/mentions-legales", "/politique-de-confidentialite", "/merci"]) {
    expect((await get(new URL(route, origin), headers, fetchImpl)).status === 200,
      "Page publique indisponible : " + route);
  }
  const image = await get(new URL("/marketing/tr1-parcours-formation.jpg", origin), headers, fetchImpl);
  expect(image.status === 200 && image.headers.get("content-type")?.startsWith("image/"),
    "Illustration du premier écran indisponible.");
  await image.body?.cancel();
  // Aucun formulaire n’est envoyé ; les données fictives restent confinées à la CI.
}

// Vercel Authentication peut refuser l’accès anonyme par un code HTTP ou par sa redirection SSO officielle.
export function isAnonymousCandidateProtected(response, origin) {
  if ([401, 403].includes(response.status)) return true;
  if (response.status !== 302) return false;
  try {
    const location = new URL(response.headers.get("location") ?? "");
    if (location.origin !== "https://vercel.com" || location.pathname !== "/sso-api" ||
        location.username || location.password || location.hash) return false;
    const urls = location.searchParams.getAll("url");
    const nonces = location.searchParams.getAll("nonce");
    if (urls.length !== 1 || nonces.length !== 1 || !nonces[0].trim()) return false;
    return new URL(urls[0]).href === new URL("/", origin).href;
  } catch {
    return false;
  }
}

export async function verifyBrandsHtml(origin, headers = {}, fetchImpl = fetch) {
  const page = await get(new URL("/marques", origin), headers, fetchImpl);
  expect(page.status === 200, "Page Marques indisponible.");
  const html = await page.text();
  for (const expected of ["Comment lancer ma gamme", 'id="brand-method-title"', 'id="contact-marque"',
    'value="brand"', 'href="https://www.tr1pharma.com/marques"']) {
    expect(html.includes(expected), "Page Marques incomplète : " + expected);
  }
  expect(!html.includes('id="brand-example-title"'), "L’exemple retiré est revenu.");
  const [robots, sitemap] = await Promise.all([
    get(new URL("/robots.txt", origin), headers, fetchImpl),
    get(new URL("/sitemap.xml", origin), headers, fetchImpl),
  ]);
  expect(robots.status === 200 && (await robots.text()).includes("https://www.tr1pharma.com/sitemap.xml"),
    "Plan du site non annoncé.");
  expect(sitemap.status === 200 && (await sitemap.text()).includes("<loc>https://www.tr1pharma.com/marques</loc>"),
    "Page Marques absente du plan du site.");
}

async function checkCandidate(candidate, manifest) {
  const origin = parseCandidate(candidate);
  const anonymous = await get(origin);
  expect(isAnonymousCandidateProtected(anonymous, origin), "Protection de la candidate Vercel non reconnue (HTTP " + anonymous.status + ") : arrêt sans promotion.");
  const api = await deploymentFor(origin.hostname);
  const id = checkDeployment(api, { host: origin.hostname });
  expect(id !== manifest.previousDeployment, "La candidate correspond à l’ancien déploiement.");
  const bypass = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
  expect(bypass, "Secret de contrôle Vercel indisponible.");
  const headers = { "x-vercel-protection-bypass": bypass };
  checkHealth(await getJson(new URL("/api/release-health", origin), headers), { appEnv: "production", releaseSha: manifest.target });
  await verifyHtml(origin, headers);
  if (Object.hasOwn(manifest.files, "src/app/(public)/marques/page.tsx")) await verifyBrandsHtml(origin, headers);
  console.log("Candidate protégée vérifiée en lecture seule : " + id);
  if (process.env.GITHUB_OUTPUT) {
    const { appendFileSync } = await import("node:fs");
    appendFileSync(process.env.GITHUB_OUTPUT, "deployment_id=" + id + "\n");
  }
  return id;
}

async function promote(candidate, manifest) {
  checkConfirmation(process.env.RELEASE_MODE, process.env.CONFIRM_VITRINE);
  expect(process.env.RELEASE_MODE === "publish", "Pas de promotion en mode préparation.");
  const id = await checkCandidate(candidate, manifest);
  await checkLiveBaseline(manifest);
  const response = await fetch("https://api.vercel.com/v10/projects/" + PROD.project + "/promote/" + id + "?teamId=" + PROD.team, {
    method: "POST", headers: vercelHeaders(), redirect: "manual", signal: AbortSignal.timeout(20_000),
  });
  expect([201, 202].includes(response.status), "Vercel n’a pas confirmé la demande de promotion (" + response.status + ").");
  for (let attempt = 0; attempt < 20; attempt++) {
    try {
      checkDeployment(await deploymentFor(new URL(PROD.url).hostname), { id });
      checkHealth(await getJson(PROD.url + "/api/release-health"), { appEnv: "production", releaseSha: manifest.target });
      await verifyHtml(PROD.url);
      if (Object.hasOwn(manifest.files, "src/app/(public)/marques/page.tsx")) await verifyBrandsHtml(PROD.url);
      console.log("Nouvelle vitrine vérifiée sur le domaine public.");
      return;
    } catch (error) {
      if (attempt === 19) throw new Error("Promotion demandée, vérification publique non confirmée. Ne pas relancer à l’aveugle.", { cause: error });
      await sleep(5_000);
    }
  }
}

async function main() {
  const [, , command, manifestPath, argument] = process.argv;
  expect(manifestPath, "Manifeste requis.");
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  switch (command) {
    case "gate":
      checkConfirmation(process.env.RELEASE_MODE, process.env.CONFIRM_VITRINE);
      gate({ manifest, repository: argument, target: process.env.RELEASE_SHA });
      console.log("Empreintes et périmètre vitrine vérifiés.");
      break;
    case "baseline": await checkLiveBaseline(manifest); break;
    case "ledger": verifyLedger(argument); break;
    case "candidate": await checkCandidate(argument, manifest); break;
    case "promote": await promote(argument, manifest); break;
    default: throw new Error("Contrôle vitrine inconnu.");
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((error) => { console.error(error.message); process.exitCode = 1; });
}
