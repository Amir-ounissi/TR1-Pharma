import { execFileSync } from "node:child_process";
import { appendFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

function check(ok, message) {
  if (!ok) throw new Error(message);
}

export function validateLocal(api, database) {
  check(api === "http://127.0.0.1:54321", "API de test hors de la boucle locale.");
  const url = new URL(database);
  check(["postgres:", "postgresql:"].includes(url.protocol) && url.host === "127.0.0.1:54322"
    && url.pathname === "/postgres" && !url.search && !url.hash, "Base distante ou options non autorisées.");
}

export function validateBaseline(health, project, previous) {
  check(health?.ok === true && health.service === "tr1-pharma" && health.appEnv === "production"
    && project && health.supabaseProjectRef === project, "Cible de production inattendue.");
  check(/^[0-9a-f]{40}$/.test(health.releaseSha), "Version publique inconnue.");
  if (previous) check(health.releaseSha === previous, "La production a changé pendant la préparation.");
  return health.releaseSha;
}

export function verifyProof(run, jobs, sha) {
  check(run.head_sha === sha && run.head_branch === "main" && run.conclusion === "success"
    && run.path === ".github/workflows/release-staging.yml" && ["workflow_dispatch", "push"].includes(run.event),
  "La préproduction validée doit correspondre au commit de main.");
  check(jobs.some(job => job.name === "Staging temporaire" && job.conclusion === "success"),
    "Aucune preuve de validation sur base temporaire.");
}

const git = (...args) => execFileSync("git", args, {encoding:"utf8"}).trim();

export function checkScope(base, sha) {
  check(git("rev-parse","HEAD") === sha, "Commit local inattendu.");
  git("merge-base","--is-ancestor",base,sha);
  check(!git("diff","--name-only",base,sha,"--","supabase/"),
    "Changement Supabase détecté. Utiliser la préproduction hébergée.");
}

async function main(mode) {
  const { RELEASE_SHA: sha, GITHUB_REPOSITORY, GITHUB_OUTPUT, CURRENT_PRODUCTION_SUPABASE_PROJECT_REF } = process.env;
  if (mode === "local") return validateLocal(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.STAGING_DATABASE_URL);
  check(/^[0-9a-f]{40}$/.test(sha) && git("rev-parse","HEAD") === sha, "SHA de livraison invalide.");
  if (mode === "select") {
    const temporary = git("log","-1","--format=%s").includes("[staging-local]");
    appendFileSync(GITHUB_OUTPUT, "temporary=" + temporary + "\n");
  } else if (mode === "proof") {
    const id = process.argv[3];
    check(/^\d+$/.test(id), "ID de préproduction manquant.");
    const api = suffix => JSON.parse(execFileSync("gh", ["api", "repos/" + GITHUB_REPOSITORY + "/actions/runs/" + id + suffix], {encoding:"utf8"}));
    verifyProof(api(""), api("/jobs").jobs, sha);
  } else if (mode === "baseline") {
    const response = await fetch("https://www.tr1pharma.com/api/release-health", {
      redirect:"error", cache:"no-store", signal:AbortSignal.timeout(15000),
    });
    check(response.ok, "Version publique indisponible.");
    const base = validateBaseline(await response.json(), CURRENT_PRODUCTION_SUPABASE_PROJECT_REF, process.env.BASELINE_SHA);
    checkScope(base, sha);
    const ref = git("ls-remote","origin","refs/heads/main").split(/\s/)[0];
    check(ref === sha, "Une version plus récente a été fusionnée sur main.");
    appendFileSync(GITHUB_OUTPUT, "baseline=" + base + "\n");
    console.log("Version publique vérifiée : " + base + ". Aucun changement Supabase.");
  } else throw new Error("Mode de contrôle inconnu.");
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main(process.argv[2]);
