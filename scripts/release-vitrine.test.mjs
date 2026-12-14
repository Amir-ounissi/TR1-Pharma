import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  PROD, checkConfirmation, checkDeployment, checkHealth, checkHome, compareLedger,
  gate, isAnonymousCandidateProtected, ledgerConnection, parseCandidate, parseChanges, readDatabaseUrl, verifyHtml, verifyBrandsHtml,
} from "./release-vitrine.mjs";

const scriptPath = fileURLToPath(new URL("./release-vitrine.mjs", import.meta.url));
const approved = JSON.parse(readFileSync(new URL("../.ops/vitrine-release.json", import.meta.url), "utf8"));

test("la préparation n’autorise pas une promotion", () => {
  checkConfirmation("prepare", "PREPARER_VITRINE");
  checkConfirmation("publish", "PUBLIER_VITRINE");
  assert.throws(() => checkConfirmation("prepare", "PUBLIER_VITRINE"), /confirmation/);
  assert.throws(() => checkConfirmation("publish", "PREPARER_VITRINE"), /confirmation/);
  const result = spawnSync(process.execPath, [scriptPath, "promote", ".ops/vitrine-release.json", "https://tr-1-pharma-example.vercel.app"], {
    cwd: fileURLToPath(new URL("../", import.meta.url)),
    encoding: "utf8", timeout: 5000,
    env: { ...process.env, RELEASE_MODE: "prepare", CONFIRM_VITRINE: "PREPARER_VITRINE" },
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Pas de promotion/);
});

test("les migrations, le catalogue, les workflows et le backend sont hors périmètre", () => {
  for (const path of [
    "supabase/migrations/20261209000000_change.sql", "src/app/(public)/actions.ts",
    "v2/src/app/page.tsx", "vercel.json", ".github/workflows/release-production.yml",
    ".github/workflows/release-vitrine.yml", ".ops/vitrine-release.json", "scripts/arbitrary.mjs",
  ]) assert.throws(() => parseChanges("M\0" + path + "\0"), /hors périmètre/);
  for (const status of ["D", "R100", "T"]) {
    assert.throws(() => parseChanges(status + "\0src/app/(public)/page.tsx\0"), /type non autorisé/);
  }
  assert.throws(() => parseChanges("M\0src/app/(public)/page.tsx"), /illisible/);
  assert.throws(() => parseChanges("M\0src/app/(public)/page.tsx\0M\0src/app/(public)/page.tsx\0"), /double/);
});

test("le garde contrôle l’ascendance, la liste exacte des fichiers et leurs empreintes", (t) => {
  const repository = mkdtempSync(join(tmpdir(), "tr1-vitrine-gate-"));
  t.after(() => rmSync(repository, { recursive: true, force: true }));
  const git = (...args) => execFileSync("git", args, { cwd: repository, encoding: "utf8" }).trim();
  const file = "src/app/(public)/page.tsx";
  git("init", "--quiet", "-b", "main");
  git("config", "user.email", "test@example.invalid");
  git("config", "user.name", "TR1 fixture");
  mkdirSync(join(repository, dirname(file)), { recursive: true });
  writeFileSync(join(repository, file), "ancienne vitrine\n");
  git("add", ".");
  git("commit", "-qm", "base");
  const base = git("rev-parse", "HEAD");
  writeFileSync(join(repository, file), "nouvelle vitrine\n");
  git("add", ".");
  git("commit", "-qm", "reviewed");
  const target = git("rev-parse", "HEAD");
  const manifest = { base, target, previousDeployment: approved.previousDeployment, baselineHealth: { appEnv: "production", releaseSha: base },
    files: { [file]: { status: "M", blob: git("rev-parse", target + ":" + file) } } };
  const gitRef = "refs/heads/main";
  assert.deepEqual(gate({ manifest, repository, target, gitRef }), [["M", file]]);
  assert.throws(() => gate({
    manifest: { ...manifest, baselineHealth: { appEnv: "production", releaseSha: target } }, repository, target, gitRef,
  }), /Empreinte applicative de départ divergente/);
  assert.throws(() => gate({ manifest, repository, target: base, gitRef }), /SHA/);
  assert.throws(() => gate({ manifest: { ...manifest, files: {} }, repository, target, gitRef }), /diff/);
  assert.throws(() => gate({
    manifest: { ...manifest, files: { [file]: { status: "M", blob: "a".repeat(40) } } },
    repository, target, gitRef,
  }), /contenu non approuvé/);
  git("branch", "old-only", base);
  assert.throws(() => gate({ manifest, repository, target, gitRef: "refs/heads/old-only" }));
});

test("connexion TLS de production vérifiée et historique exact, sans accepter un autre projet", () => {
  const direct = "postgresql://postgres:test@db." + PROD.supabase + ".supabase.co:5432/postgres";
  const pool = "postgresql://postgres." + PROD.supabase + ":test@aws-1-eu-west-3.pooler.supabase.com:5432/postgres";
  assert.match(readDatabaseUrl(direct), /sslmode=require$/);
  assert.match(readDatabaseUrl(pool + "?sslmode=verify-full"), /sslmode=verify-full$/);
  assert.throws(() => readDatabaseUrl(direct + "?sslmode=disable"), /TLS/);
  assert.throws(() => readDatabaseUrl(pool.replace(":5432", ":6543")), /hors du projet/);
  assert.throws(() => readDatabaseUrl(pool.replace("pooler.supabase.com", "example.invalid")), /hors du projet/);
  assert.throws(() => readDatabaseUrl(pool.replace("postgres." + PROD.supabase, "postgres.otherproject")), /hors du projet/);
  const versions = ["20261208000000", "20261209000000"];
  compareLedger(versions, versions.join("\n") + "\n");
  assert.throws(() => compareLedger(versions, versions[0]), /différent/);
  assert.throws(() => compareLedger(versions, [...versions].reverse().join("\n")), /différent/);
});

test("la candidate et l’ancien déploiement ne sont acceptés que sur le bon projet", () => {
  const host = "tr-1-pharma-exemple.vercel.app";
  assert.equal(parseCandidate("https://" + host).hostname, host);
  for (const url of ["https://catalogue.tr1pharma.com", "https://tr-1-pharma-exemple.vercel.app.invalid",
    "https://tr-1-pharma-exemple.vercel.app/@autre", "https://user@tr-1-pharma-exemple.vercel.app"]) {
    assert.throws(() => parseCandidate(url), /périmètre/);
  }
  const deployment = {
    project: { id: PROD.project }, id: approved.previousDeployment, url: host,
    target: "production", readyState: "READY", meta: { githubCommitSha: approved.base },
  };
  assert.equal(checkDeployment(deployment, { host, baselineSha: approved.base }), approved.previousDeployment);
  assert.throws(() => checkDeployment({ ...deployment, target: "preview" }), /inattendu/);
  assert.throws(() => checkDeployment({ ...deployment, projectId: "prj_wrong" }), /inattendu/);
  assert.throws(() => checkDeployment(deployment, { id: "dpl_other" }), /ne pointe plus/);
  assert.throws(() => checkDeployment(deployment, { baselineSha: approved.target }), /Empreinte/);
  const productionHealth = {
    ok: true, service: "tr1-pharma", appEnv: "production", releaseSha: approved.target, supabaseProjectRef: PROD.supabase,
  };
  checkHealth(productionHealth, { appEnv: "production", releaseSha: approved.target });
  assert.throws(() => checkHealth({ ...productionHealth, supabaseProjectRef: "different" }, productionHealth), /inattendue/);
  assert.throws(() => checkHealth(productionHealth, approved.baselineHealth), /inattendue/);
});

test("le smoke vérifie les CTA, les formulaires et les pages en GET uniquement, sans redirection", async () => {
  const html = `<h1>Du premier référencement aux ventes au comptoir, <span>un partenaire qui reste.</span></h1>
    <a href="#contact-pharmacie">Échanger pour mon officine</a>
    <div id="contact-pharmacie"><input value="pharmacy"></div><div id="contact-marque"><input value="brand"></div>`;
  checkHome(html);
  assert.throws(() => checkHome(html.replace('id="contact-pharmacie"', "")), /incomplète/);
  const urls = [];
  await verifyHtml("https://tr-1-pharma-example.vercel.app", { "x-test": "fixture" }, async (url, options) => {
    assert.equal(url.host, "tr-1-pharma-example.vercel.app");
    assert.equal(options.method, "GET");
    assert.equal(options.redirect, "manual");
    assert.equal(options.headers["x-test"], "fixture");
    urls.push(url.pathname);
    if (url.pathname.endsWith(".jpg")) return new Response("photo", { headers: { "content-type": "image/jpeg" } });
    return new Response(html);
  });
  assert.deepEqual(urls, ["/", "/mentions-legales", "/politique-de-confidentialite", "/merci", "/marketing/tr1-parcours-formation.jpg"]);
});

test("psql reçoit les paramètres explicites, sans adresse avec mot de passe dans ses arguments ou son environnement", (t) => {
  const root = mkdtempSync(join(tmpdir(), "tr1-ledger-test-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const migrations = join(root, "supabase/migrations");
  mkdirSync(migrations, { recursive: true });
  writeFileSync(join(migrations, "20261208000000_fixture.sql"), "SELECT 1;\n");
  const host = "aws-1-eu-west-3.pooler.supabase.com";
  const user = "postgres." + PROD.supabase;
  const pw = "faux:mot\\de:passe";
  const url = `postgresql://${user}:${encodeURIComponent(pw)}@${host}:5432/postgres?sslmode=verify-full`;
  const expected = `${host}:5432:postgres:${user}:faux\\:mot\\\\de\\:passe\n`;
  const connection = ledgerConnection(url);
  assert.equal(connection.entry, expected);
  assert.throws(() => ledgerConnection(url.replace(encodeURIComponent(pw), "exemple%0Aautre")), /format inattendu/);
  const executable = join(root, "psql");
  const capture = join(root, "capture");
  const nodeStub = [
    "#!" + process.execPath,
    "const { readFileSync, statSync, writeFileSync } = require('node:fs');",
    "const assert = require('node:assert/strict');",
    `assert.equal(process.env.PGHOST, ${JSON.stringify(host)});`,
    `assert.equal(process.env.PGUSER, ${JSON.stringify(user)});`,
    "assert.equal(process.env.PGPORT, '5432');",
    "assert.equal(process.env.PGDATABASE, 'postgres');",
    "assert.equal(process.env.PGSSLMODE, 'verify-full');",
    "assert.match(process.env.PGOPTIONS, /default_transaction_read_only=on/);",
    "assert.equal(process.env.PGPASSWORD, undefined);",
    "assert.equal(process.env.PRODUCTION_DATABASE_URL, undefined);",
    "assert.equal(statSync(process.env.PGPASSFILE).mode & 0o777, 0o600);",
    `assert.equal(readFileSync(process.env.PGPASSFILE, 'utf8'), ${JSON.stringify(expected)});`,
    "assert(process.argv.includes('--no-password'));",
    "assert.match(process.argv.join(' '), /BEGIN READ ONLY; SELECT version FROM supabase_migrations\\.schema_migrations ORDER BY version; ROLLBACK;/);",
    "assert(!process.argv.join(' ').includes('faux'));",
    `writeFileSync(${JSON.stringify(capture)}, process.env.PGPASSFILE);`,
    "process.stdout.write('20261208000000\\n');",
  ].join("\n");
  writeFileSync(executable, nodeStub, { mode: 0o700 });
  const result = spawnSync(process.execPath, [scriptPath, "ledger", ".ops/vitrine-release.json", root], {
    cwd: fileURLToPath(new URL("../", import.meta.url)), encoding: "utf8", timeout: 5000,
    env: { ...process.env, PATH: root + ":" + process.env.PATH, PRODUCTION_DATABASE_URL: url },
  });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /1 migrations, lecture seule/);
  const passfile = readFileSync(capture, "utf8");
  assert.throws(() => readFileSync(passfile), { code: "ENOENT" });
  writeFileSync(executable, "#!" + process.execPath + "\nprocess.stderr.write('secret-fictif: password authentication failed'); process.exit(1);\n", { mode: 0o700 });
  const failure = spawnSync(process.execPath, [scriptPath, "ledger", ".ops/vitrine-release.json", root], {
    cwd: fileURLToPath(new URL("../", import.meta.url)), encoding: "utf8", timeout: 5000,
    env: { ...process.env, PATH: root + ":" + process.env.PATH, PRODUCTION_DATABASE_URL: url },
  });
  assert.equal(failure.status, 1);
  assert.match(failure.stderr, /authentification refusée/);
  assert.doesNotMatch(failure.stderr, /secret-fictif/);
});

test("la candidate n’est pas publique : seuls un refus d’accès ou son écran SSO Vercel exact sont acceptés", () => {
  const origin = "https://tr-1-pharma-exemple.vercel.app";
  const sso = (destination, locator = "https://vercel.com/sso-api", nonce = "jeton-de-test") => {
    const endpoint = new URL(locator);
    endpoint.searchParams.set("url", destination);
    if (nonce !== null) endpoint.searchParams.set("nonce", nonce);
    return new Response(null, { status: 302, headers: { location: endpoint.href } });
  };
  assert.equal(isAnonymousCandidateProtected(new Response(null, { status: 401 }), origin), true);
  assert.equal(isAnonymousCandidateProtected(new Response(null, { status: 403 }), origin), true);
  assert.equal(isAnonymousCandidateProtected(sso(origin + "/"), origin), true);
  assert.equal(isAnonymousCandidateProtected(new Response("public"), origin), false);
  assert.equal(isAnonymousCandidateProtected(sso("https://catalogue.tr1pharma.com/"), origin), false);
  assert.equal(isAnonymousCandidateProtected(sso(origin + "/autre"), origin), false);
  assert.equal(isAnonymousCandidateProtected(sso(origin, "https://vercel.com.example.invalid/sso-api"), origin), false);
  assert.equal(isAnonymousCandidateProtected(sso(origin, "https://vercel.com/login"), origin), false);
  assert.equal(isAnonymousCandidateProtected(sso(origin, "http://vercel.com/sso-api"), origin), false);
  assert.equal(isAnonymousCandidateProtected(sso(origin, undefined, null), origin), false);
  assert.equal(isAnonymousCandidateProtected(new Response(null, { status: 302, headers: { location: "/" } }), origin), false);
  const duplicate = "https://vercel.com/sso-api?nonce=test&url=" + encodeURIComponent(origin) + "&url=https%3A%2F%2Fcatalogue.tr1pharma.com";
  assert.equal(isAnonymousCandidateProtected(new Response(null, { status: 302, headers: { location: duplicate } }), origin), false);
});

test("la publication de Marques vérifie le formulaire, le plan du site et le retrait de l’exemple en GET", async () => {
  const url = "https://tr-1-pharma-example.vercel.app";
  const page = '<h1>Comment lancer ma gamme</h1><h2 id="brand-method-title">Méthode</h2><section id="contact-marque"><input value="brand"></section><link rel="canonical" href="https://www.tr1pharma.com/marques">';
  const mock = (payload) => async (request, options) => {
    assert.equal(request.origin, url);
    assert.equal(options.method, "GET");
    if (request.pathname === "/marques") return new Response(payload);
    if (request.pathname === "/robots.txt") return new Response("Sitemap: https://www.tr1pharma.com/sitemap.xml");
    if (request.pathname === "/sitemap.xml") return new Response("<loc>https://www.tr1pharma.com/marques</loc>");
    return new Response(null, { status: 404 });
  };
  await verifyBrandsHtml(url, {}, mock(page));
  await assert.rejects(verifyBrandsHtml(url, {}, mock(page + '<section id="brand-example-title" />')), /exemple retiré/);
  await assert.rejects(verifyBrandsHtml(url, {}, mock(page.replace('value="brand"', ""))), /incomplète/);
});
