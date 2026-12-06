import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm, unlink, rename, symlink } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import { join, resolve, relative, isAbsolute, sep } from "node:path";
import { creerFermeturesDepot } from "../../scripts/lib/experiences-fermetures-depot.mjs";
import { creerLecteurSources } from "../../scripts/lib/experiences-sources.mjs";
import { verifierExperiences } from "../../scripts/check-experiences.mjs";

const source = "src/pedagogy/regle.js", code = "throw Error('ne pas exécuter'); export const seuil=1;";
const sha = s => createHash("sha256").update(s).digest("hex");
async function fixture(t) {
  const espace = resolve(tmpdir()), cwd = await mkdtemp(join(espace, "s6-fermetures-"));
  t.after(async () => {
    const r = relative(espace, resolve(cwd));
    assert.ok(r && !isAbsolute(r) && r !== ".." && !r.startsWith(".." + sep));
    await rm(cwd, { recursive: true, force: true });
  });
  const git = (...args) => execFileSync("git", ["-c", "core.autocrlf=false", ...args], { cwd, encoding: "utf8", stdio: ["pipe", "pipe", "pipe"] }).trim();
  await mkdir(join(cwd, "src/pedagogy"), { recursive: true });
  await mkdir(join(cwd, "docs")); await mkdir(join(cwd, "experiences"));
  await writeFile(join(cwd, source), code);
  await writeFile(join(cwd, "docs/source.md"), "# Source\n\nProposition synthétique.\n");
  git("init", "-q"); git("add", "."); git("-c", "user.name=Fixture", "-c", "user.email=tests@example.invalid", "commit", "-qm", "Source préparée");
  const revision = git("rev-parse", "HEAD"), reference = { id: "fixture", version: 1 };
  git("update-ref", "refs/remotes/origin/main", revision);
  const registre = { formatVersion: 1, closures: [{ ...reference, lifecycle: "current", sourceRevision: revision, kind: "es-modules", roots: [source],
    sources: [{ path: source, format: "module-data", sha256LF: sha(code), imports: [] }],
    adoption: { status: "proposed", source: { path: "docs/source.md", anchor: "Source" } } }] };
  const enregistrer = () => writeFile(join(cwd, "experiences/fermetures-sources.json"), JSON.stringify(registre));
  await enregistrer();
  return { cwd, git, revision, reference, registre, enregistrer };
}

test("dépôt S6 : fermeture contrôlée même sans expérience, proposition distincte d'une adoption", async t => {
  const f = await fixture(t), r = await verifierExperiences(f.cwd);
  assert.equal(r.objects, 0);
  assert.equal(r.errors, 0);
  assert.equal(r.verdict, "WARNING");
  assert.ok(r.issues.some(i => i.rule === "S6-EVIDENCE-REVIEW" && i.location.includes("fermetures-sources.json")));
  const l = creerFermeturesDepot(f.cwd);
  const donnees = await l.verifierToutes(ref => creerLecteurSources(f.cwd).document(ref));
  assert.equal(donnees[0].adoption.status, "proposed");
  assert.equal(donnees[0].kind, "es-modules");
  assert.deepEqual(donnees[0].paths, [source]);
  assert.equal((await l.resoudre(f.reference)).lire(source), code);
});

test("dépôt S6 : dérive courante refusée et état Git antérieur lisible sans registre futur", async t => {
  const f = await fixture(t);
  await writeFile(join(f.cwd, source), code.replace("seuil=1", "seuil=2"));
  const r = await verifierExperiences(f.cwd);
  assert.ok(r.issues.some(i => i.rule === "S6-SOURCE"));
  const l = creerFermeturesDepot(f.cwd);
  await assert.rejects(l.resoudre(f.reference), /différente/);
  assert.equal((await l.resoudre(f.reference, { archiveOnly: true })).lire(source), code);
  assert.deepEqual(await creerFermeturesDepot(f.cwd, f.revision).verifierToutes(), [], "le registre non encore créé n'est pas importé depuis le présent");
});

test("dépôt S6 : un blob de lien symbolique ou un objet tree ne devient pas une source de commit", async t => {
  const f = await fixture(t);
  const blob = execFileSync("git", ["hash-object", "-w", "--stdin"], { cwd: f.cwd, input: "../ailleurs.js", encoding: "utf8" }).trim();
  f.git("update-index", "--cacheinfo", "120000," + blob + "," + source);
  f.git("-c", "user.name=Fixture", "-c", "user.email=tests@example.invalid", "commit", "-qm", "Lien interdit");
  f.registre.closures[0].sourceRevision = f.git("rev-parse", "HEAD");
  f.registre.closures[0].sources[0].sha256LF = sha("../ailleurs.js");
  await f.enregistrer();
  await assert.rejects(creerFermeturesDepot(f.cwd).resoudre(f.reference), /régulière/);
  f.registre.closures[0].sourceRevision = f.git("rev-parse", "HEAD^{tree}"); await f.enregistrer();
  await assert.rejects(creerFermeturesDepot(f.cwd).resoudre(f.reference), /commit/);
});

test("dépôt S6 : preuve documentaire absente et registre vide mal formé sont des erreurs", async t => {
  const f = await fixture(t);
  await unlink(join(f.cwd, "docs/source.md"));
  assert.ok((await verifierExperiences(f.cwd)).issues.some(i => i.rule === "S6-SOURCE"));
  await writeFile(join(f.cwd, "experiences/fermetures-sources.json"), '{"formatVersion":1,"closures":[],"learnerId":"refuse"}');
  assert.ok((await verifierExperiences(f.cwd)).issues.some(i => i.rule === "S6-SOURCE"));
});

test("dépôt S6 : un alias de dossier ne change pas silencieusement le contexte des imports", async t => {
  const f = await fixture(t), original = join(f.cwd, "src/pedagogy"), destination = join(f.cwd, "src/deplace");
  for (const p of [original, destination]) assert.ok(resolve(p).startsWith(resolve(f.cwd) + sep));
  await rename(original, destination);
  try { await symlink(destination, original, process.platform === "win32" ? "junction" : "dir"); }
  catch (e) { if (["EPERM", "EACCES"].includes(e.code)) { t.skip("Liens de dossiers indisponibles sur cet hôte"); return; } throw e; }
  await assert.rejects(creerFermeturesDepot(f.cwd).resoudre(f.reference), /sans alias/);
});

test("dépôt S6 : une ancienne fermeture reste archivée lorsque la version courante évolue", async t => {
  const f = await fixture(t), nouveauCode = code.replace("seuil=1", "seuil=2");
  f.registre.closures[0].lifecycle = "archived";
  await writeFile(join(f.cwd, source), nouveauCode);
  f.git("add", "src"); f.git("-c", "user.name=Fixture", "-c", "user.email=tests@example.invalid", "commit", "-qm", "Nouvelle préparation");
  const nouvelle = structuredClone(f.registre.closures[0]);
  nouvelle.version = 2; nouvelle.lifecycle = "current"; nouvelle.sourceRevision = f.git("rev-parse", "HEAD");
  nouvelle.sources[0].sha256LF = sha(nouveauCode); f.registre.closures.push(nouvelle); await f.enregistrer();
  const l = creerFermeturesDepot(f.cwd);
  await assert.rejects(l.resoudre(f.reference), /archivée/);
  assert.equal((await l.resoudre(f.reference, { archiveOnly: true })).lire(source), code);
  assert.equal((await l.resoudre({ id: "fixture", version: 2 })).lire(source), nouveauCode);
  assert.equal((await l.verifierToutes(ref => creerLecteurSources(f.cwd).document(ref))).length, 2);
  assert.equal((await verifierExperiences(f.cwd)).errors, 0);
});

test("dépôt S6 : un commit disponible mais étranger à l'historique ne remplace pas la préparation", async t => {
  const f = await fixture(t), tree = f.git("rev-parse", "HEAD^{tree}");
  const etranger = f.git("-c", "user.name=Fixture", "-c", "user.email=tests@example.invalid", "commit-tree", tree, "-m", "Préparation étrangère");
  f.registre.closures[0].sourceRevision = etranger; await f.enregistrer();
  await assert.rejects(creerFermeturesDepot(f.cwd).resoudre(f.reference), /historique/);
});

test("dépôt S6 : le SHA de preuve d'adoption doit exister dans l'historique", async t => {
  const f = await fixture(t);
  f.registre.closures[0].adoption = { ...f.registre.closures[0].adoption, status: "adopted", revision: "f".repeat(40) };
  await f.enregistrer();
  assert.ok((await verifierExperiences(f.cwd)).issues.some(i => i.rule === "S6-SOURCE"));
});

test("dépôt S6 : la référence documentaire d'une adoption se lit au SHA déclaré", async t => {
  const f = await fixture(t);
  f.registre.closures[0].adoption = { ...f.registre.closures[0].adoption, status: "adopted", revision: f.revision };
  await f.enregistrer();
  await writeFile(join(f.cwd, "docs/source.md"), "# Autre section\n\nLe document courant a évolué.\n");
  const r = await verifierExperiences(f.cwd);
  assert.equal(r.errors, 0, "la section Source existe bien à la révision de preuve");
  assert.equal(r.warnings, 0, "ce contrôle vérifie l'existence de la preuve, pas l'identité de l'approbateur");
});

test("dépôt S6 : une fermeture enregistrée sur main ne se réécrit ni ne disparaît sous la même version", async t => {
  const f = await fixture(t);
  f.git("add", "experiences"); f.git("-c", "user.name=Fixture", "-c", "user.email=tests@example.invalid", "commit", "-qm", "Registre de référence");
  f.git("update-ref", "refs/remotes/origin/main", f.git("rev-parse", "HEAD"));
  const modifie = structuredClone(f.registre);
  f.registre.closures[0].sources[0].sha256LF = "f".repeat(64); await f.enregistrer();
  await assert.rejects(creerFermeturesDepot(f.cwd).verifierToutes(ref => creerLecteurSources(f.cwd).document(ref)), /réécrite/);
  f.registre.closures.length = 0; await f.enregistrer();
  await assert.rejects(creerFermeturesDepot(f.cwd).verifierToutes(), /supprimée/);
  await writeFile(join(f.cwd, "experiences/fermetures-sources.json"), JSON.stringify(modifie));
  await unlink(join(f.cwd, "experiences/fermetures-sources.json"));
  assert.ok((await verifierExperiences(f.cwd)).issues.some(i => i.rule === "S6-SOURCE"), "supprimer le fichier ne cache pas l'historique");
});
