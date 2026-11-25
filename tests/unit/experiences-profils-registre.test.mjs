import test from "node:test";
import assert from "node:assert/strict";
import { readFile, writeFile, mkdir, mkdtemp, rm, unlink } from "node:fs/promises";
import { resolve, relative, isAbsolute, join, sep } from "node:path";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { creerProfilsDepot, verifierHistoireProfils } from "../../scripts/lib/experiences-profils.mjs";
import { verifierExperiences } from "../../scripts/check-experiences.mjs";

const root = new URL("../../", import.meta.url);
const registre = JSON.parse(await readFile(new URL("experiences/profils.json", root), "utf8"));
const path = registre.profiles[0].implementation;
const code = await readFile(new URL(path, root), "utf8");
const sha = s => createHash("sha256").update(s.replace(/\r\n/g, "\n")).digest("hex");
async function fixture(t, { publier = true } = {}) {
  const espace = resolve(tmpdir()), cwd = await mkdtemp(join(espace, "s6-profils-"));
  t.after(async () => {
    const r = relative(espace, resolve(cwd));
    assert.ok(r && !isAbsolute(r) && r !== ".." && !r.startsWith(".." + sep));
    await rm(cwd, { recursive: true, force: true });
  });
  const git = (...args) => execFileSync("git", ["-c", "core.autocrlf=false", ...args], { cwd, encoding: "utf8", stdio: ["pipe", "pipe", "pipe"] }).trim();
  await mkdir(join(cwd, "scripts/lib"), { recursive: true });
  await mkdir(join(cwd, "experiences"));
  for (const fichier of new Set(registre.profiles.map(p => p.implementation)))
    await writeFile(join(cwd, fichier), await readFile(new URL(fichier, root), "utf8"));
  await writeFile(join(cwd, "experiences/profils.json"), JSON.stringify(registre));
  git("init", "-q");
  const commit = () => { git("add", "."); git("-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "commit", "-qm", "Fixture des profils"); git("update-ref", "refs/remotes/origin/main", "HEAD"); };
  if (publier) commit();
  else {
    git("-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "commit", "--allow-empty", "-qm", "Base sans profils");
    git("update-ref", "refs/remotes/origin/main", "HEAD");
  }
  return { cwd, git, commit };
}

test("profils : registre réel contrôlé sans corpus ni promotion d'adoption", async t => {
  const { cwd } = await fixture(t);
  const l = creerProfilsDepot(cwd), index = await l.verifierToutes();
  assert.equal(index.size, 4);
  index.get("circle-lesson@1").sha256 = "0".repeat(64);
  assert.equal((await l.verifierToutes()).get("circle-lesson@1").sha256, sha(code));
  const rapport = await verifierExperiences(cwd);
  assert.equal(rapport.objects, 0); assert.equal(rapport.errors, 0);
  await assert.rejects(l.valider({ prepared: { id: "circle-lesson", version: 2 } }, {}), /absent/);
});

test("profils : refuse un code et son hash remplacés ensemble avant publication", async t => {
  const { cwd } = await fixture(t, { publier: false });
  const autre = code + "\nthrow Error('ne pas exécuter');\n";
  await writeFile(join(cwd, path), autre);
  const r = structuredClone(registre); r.profiles.forEach(p => { p.sha256 = sha(autre); });
  await writeFile(join(cwd, "experiences/profils.json"), JSON.stringify(r));
  await assert.rejects(creerProfilsDepot(cwd).verifierToutes(), /réécrit|code chargé/);
  const rapport = await verifierExperiences(cwd);
  assert.ok(rapport.issues.some(i => i.rule === "S6-SOURCE" && i.location === "experiences/profils.json"));
});

test("profils : conserve une dérive historique du fichier même après restauration", async t => {
  const { cwd, commit } = await fixture(t);
  await writeFile(join(cwd, path), code + "\n// altération de la version figée\n"); commit();
  await writeFile(join(cwd, path), code); commit();
  await assert.rejects(creerProfilsDepot(cwd).verifierToutes(), /historique/);
});

test("profils : registre publié vide ou supprimé ne contourne pas la conservation", async t => {
  const { cwd } = await fixture(t);
  await writeFile(join(cwd, "experiences/profils.json"), '{"formatVersion":1,"profiles":[]}');
  await assert.rejects(creerProfilsDepot(cwd).verifierToutes(), /supprimé/);
  await unlink(join(cwd, "experiences/profils.json"));
  await assert.rejects(creerProfilsDepot(cwd).verifierToutes(), /supprimé/);
});

test("profils : un blob Git de lien ne vaut pas fichier d'implémentation régulier", async t => {
  const { cwd, git } = await fixture(t);
  const blob = git("rev-parse", "HEAD:" + path);
  git("update-index", "--cacheinfo", "120000", blob, path);
  git("-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "commit", "-qm", "Mode de lien synthétique");
  git("update-ref", "refs/remotes/origin/main", "HEAD");
  await assert.rejects(creerProfilsDepot(cwd).verifierToutes(), /non régulier/);
});

test("profils : statut déprécié irréversible, doublons et champs libres refusés", () => {
  const deprecie = structuredClone(registre); deprecie.profiles[0].status = "deprecated";
  verifierHistoireProfils([registre], deprecie);
  assert.throws(() => verifierHistoireProfils([registre, deprecie], registre), /réactivé/);
  const doublon = structuredClone(registre); doublon.profiles.push(doublon.profiles[0]);
  assert.throws(() => verifierHistoireProfils([], doublon), /dupliqué/);
  const libre = structuredClone(registre); libre.profiles[0].callback = "arbitraire";
  assert.throws(() => verifierHistoireProfils([], libre), /schéma/);
});
