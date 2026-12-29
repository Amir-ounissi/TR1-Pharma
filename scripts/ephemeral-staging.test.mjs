import test from "node:test";
import assert from "node:assert/strict";
import { validateBaseline, validateLocal, verifyProof } from "./ephemeral-staging.mjs";

const sha = "a".repeat(40);
const live = {ok:true, appEnv:"production", service:"tr1-pharma", releaseSha:sha, supabaseProjectRef:"expected"};
const urls = ["http://127.0.0.1:54321", "postgresql://postgres:test@127.0.0.1:54322/postgres"];

test("seuls les points de connexion de la pile locale sont acceptés", () => {
  assert.doesNotThrow(() => validateLocal(...urls));
  assert.throws(() => validateLocal("https://example.org", urls[1]));
  assert.throws(() => validateLocal(urls[0], urls[1].replace("127.0.0.1", "example.org")));
  assert.throws(() => validateLocal(urls[0], urls[1] + "?host=example.org"));
});
test("la base publique et la version de départ doivent rester les mêmes", () => {
  assert.equal(validateBaseline(live, "expected", sha), sha);
  for (const patch of [{ok:false},{appEnv:"staging"},{service:"other"},{supabaseProjectRef:"other"},{releaseSha:"bad"},{releaseSha:"b".repeat(40)}]) {
    assert.throws(() => validateBaseline({...live,...patch}, "expected", sha));
  }
});
test("la préproduction temporaire doit avoir réussi sur le même commit de main", () => {
  const run = {head_sha:sha,head_branch:"main",event:"workflow_dispatch",conclusion:"success",path:".github/workflows/release-staging.yml"};
  const jobs = [{name:"Staging temporaire", conclusion:"success"}];
  assert.doesNotThrow(() => verifyProof(run, jobs, sha));
  for (const patch of [{head_sha:"b".repeat(40)},{head_branch:"other"},{event:"pull_request"},{conclusion:"failure"},{path:"other"}]) {
    assert.throws(() => verifyProof({...run,...patch},jobs,sha));
  }
  assert.throws(() => verifyProof(run,[],sha));
  assert.throws(() => verifyProof(run,[{...jobs[0],conclusion:"skipped"}],sha));
});

test("une modification du schéma empêche une livraison temporaire", async () => {
  const { checkScope } = await import("./ephemeral-staging.mjs");
  const { execFileSync } = await import("node:child_process");
  const { mkdtempSync, rmSync, mkdirSync, writeFileSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const cwd = process.cwd();
  const work = mkdtempSync(tmpdir() + "/tr1-scope-");
  try {
    process.chdir(work);
    const git = (...args) => execFileSync("git", args, {encoding:"utf8"}).trim();
    git("init","-q");
    const commit = () => {
      git("add", ".");
      git("-c","user.name=CI","-c","user.email=ci@example.invalid","commit","-qm","fixture");
      return git("rev-parse","HEAD");
    };
    writeFileSync("app","old");
    const base = commit();
    writeFileSync("app","new");
    assert.doesNotThrow(() => checkScope(base,commit()));
    mkdirSync("supabase");
    writeFileSync("supabase/config.toml","example");
    const updated = commit();
    assert.throws(() => checkScope(base,updated),/Changement Supabase/);
  } finally {
    process.chdir(cwd);
    rmSync(work,{recursive:true,force:true});
  }
});
