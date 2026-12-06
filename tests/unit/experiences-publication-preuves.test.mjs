import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm, realpath } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve, dirname, basename } from "node:path";
import { execFileSync } from "node:child_process";
import { cheminsPublication, creerLecteurPreuvesPublication } from "../../scripts/lib/experiences-publication-preuves.mjs";

async function depot(t) {
  const parent = await realpath(tmpdir()), root = await mkdtemp(join(parent, "kermiclab-publication-"));
  t.after(async () => {
    const cible = resolve(root);
    if (dirname(cible) !== parent || !basename(cible).startsWith("kermiclab-publication-")) throw new Error("Nettoyage hors dossier de test.");
    await rm(cible, { recursive: true, force: true });
  });
  const git = (...args) => execFileSync("git", ["-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", ...args], { cwd: root, windowsHide: true, encoding: "utf8", stdio: ["pipe", "pipe", "pipe"] }).trim();
  git("init", "-q");
  await mkdir(join(root, "docs")); await writeFile(join(root, "docs/preuve.md"), "# Adoption\n\nPreuve synthétique.\n");
  git("add", "docs/preuve.md"); git("commit", "-qm", "preuve initiale");
  return { root, git, revision: git("rev-parse", "HEAD") };
}
const doc = { path: "docs/preuve.md", anchor: "adoption" };

test("preuves publication : lecture de l'archive exacte, indépendante du document courant", async t => {
  const { root, revision } = await depot(t), lecteur = creerLecteurPreuvesPublication(root);
  assert.equal(await lecteur.instantane(), revision);
  await writeFile(join(root, doc.path), "# Autre titre\n\nDocument courant modifié.\n");
  assert.equal(await lecteur.verifierDocument(doc, revision), true);
  await assert.rejects(lecteur.verifierDocument({ ...doc, anchor: "autre-titre" }, revision), /Section documentaire/);
});

test("preuves publication : snapshot figé, commit étranger, blob et référence mobile refusés", async t => {
  const { root, git, revision } = await depot(t), lecteur = creerLecteurPreuvesPublication(root);
  await lecteur.instantane();
  const blob = git("rev-parse", "HEAD:docs/preuve.md"), etranger = git("commit-tree", git("rev-parse", "HEAD^{tree}"), "-m", "autre racine");
  await writeFile(join(root, "docs/nouveau.md"), "# Adoption\n\nAutre preuve.\n");
  git("add", "docs/nouveau.md"); git("commit", "-qm", "après snapshot");
  const suivant = git("rev-parse", "HEAD");
  for (const r of ["HEAD", blob, etranger, suivant]) await assert.rejects(lecteur.verifierDocument(doc, r));
  assert.equal(await lecteur.verifierDocument(doc, revision), true);
  assert.equal(await creerLecteurPreuvesPublication(root).verifierDocument({ path: "docs/nouveau.md", anchor: "adoption" }, suivant), true);
});

test("preuves publication : l'instantané historique fournit aussi les sources effectives et les inventaires", async t => {
  const { root, git, revision } = await depot(t);
  const source = "catalogue/test/contenu.json";
  const inventaire = "docs/experiences/inventaire-pilote-json-s6.json";
  const traduction = "web/i18n/fr.json";
  const ecrire = (chemin, texte) => writeFile(join(root, chemin), texte);
  for (const chemin of [source, inventaire, traduction, cheminsPublication.manifeste])
    await mkdir(dirname(join(root, chemin)), { recursive: true });
  for (const chemin of [source, inventaire, traduction, cheminsPublication.manifeste])
    await ecrire(chemin, '{"etat":"archive"}');
  git("add", "."); git("commit", "-qm", "archives du pilote");
  const cible = git("rev-parse", "HEAD");
  for (const chemin of [source, inventaire, traduction, cheminsPublication.manifeste, "web/i18n/en.json"])
    await ecrire(chemin, '{"etat":"travail"}');
  git("add", "."); git("commit", "-qm", "evolution du pilote");
  const lecteur = creerLecteurPreuvesPublication(root, cible, { archive: true });
  const absent = creerLecteurPreuvesPublication(root, revision, { archive: true });
  assert.equal(await lecteur.instantane(), cible);
  assert.deepEqual(await lecteur.lireFichierPublication(cheminsPublication.manifeste), { etat: "archive" });
  assert.equal(await absent.lireFichierPublication(cheminsPublication.manifeste, true), undefined);
  await assert.rejects(absent.lireFichierPublication(cheminsPublication.manifeste), /Document archivé absent/);
  assert.deepEqual(await lecteur.listerTraductionsCercle(), [traduction]);
  assert.equal(await lecteur.lireFichierAssemblageCercle(traduction), '{"etat":"archive"}');
  assert.equal(await lecteur.lireSourceCourante(source), '{"etat":"archive"}');
  assert.equal(await lecteur.lireInventairePilote(inventaire), '{"etat":"archive"}');
  await assert.rejects(lecteur.lireInventairePilote(inventaire, git("rev-parse", "HEAD")), /merge-base --is-ancestor/);
});

test("preuves publication : chemins privés, traversées, document absent et arbre Git refusés", async t => {
  const { root, git } = await depot(t);
  await mkdir(join(root, "docs/dossier.md")); await writeFile(join(root, "docs/dossier.md/texte.md"), "# Adoption\n");
  git("add", "docs/dossier.md/texte.md"); git("commit", "-qm", "arbre documentaire");
  const revision = git("rev-parse", "HEAD"), lecteur = creerLecteurPreuvesPublication(root);
  for (const path of ["worker/secret.md", "catalogue-prive/test/fiche.md", "docs/../preuve.md", "docs//preuve.md", "docs/absent.md", "docs/dossier.md"])
    await assert.rejects(lecteur.verifierDocument({ path, anchor: "adoption" }, revision));
});

test("preuves publication : le relevé d'évolution est archivé avant la proposition qui le désigne", async t => {
  const { root, git, revision } = await depot(t);
  const fichier = "docs/experiences/evolution-annexe-pilote-s6.proposition.json";
  await mkdir(join(root, "docs/experiences"));
  const preuve = { revisions: { annexe: revision, reference: revision, piloteAvant: revision, piloteApres: revision } };
  await writeFile(join(root, fichier), JSON.stringify(preuve));
  git("add", fichier); git("commit", "-qm", "évolution synthétique");
  const evolution = git("rev-parse", "HEAD");
  git("commit", "--allow-empty", "-qm", "proposition synthétique");
  const proposition = git("rev-parse", "HEAD"), lecteur = creerLecteurPreuvesPublication(root);
  await writeFile(join(root, fichier), "{}");
  assert.deepEqual(await lecteur.lireEvolutionAnnexe(evolution, proposition), preuve);
  await assert.rejects(lecteur.lireEvolutionAnnexe(evolution, revision), /merge-base --is-ancestor/);
  await assert.rejects(lecteur.lireEvolutionAnnexe("HEAD", proposition), /Révision documentaire exacte/);
});

test("preuves publication : blob de lien, contenu non UTF-8 et ancre ambiguë refusés", async t => {
  const { root, git } = await depot(t);
  await writeFile(join(root, "docs/cible.txt"), "preuve.md");
  const lien = git("hash-object", "-w", "docs/cible.txt");
  git("update-index", "--add", "--cacheinfo", "120000," + lien + ",docs/lien.md");
  await writeFile(join(root, "docs/invalide.md"), Buffer.from([255]));
  await writeFile(join(root, "docs/ambigu.md"), "# Adoption\n\n# Adoption\n");
  git("add", "docs/invalide.md", "docs/ambigu.md"); git("commit", "-qm", "preuves refusées");
  const revision = git("rev-parse", "HEAD"), lecteur = creerLecteurPreuvesPublication(root);
  for (const path of ["docs/lien.md", "docs/invalide.md", "docs/ambigu.md"])
    await assert.rejects(lecteur.verifierDocument({ path, anchor: "adoption" }, revision));
});

test("preuves publication : dépôt incomplet et sous-dossier ne prouvent pas une adoption", async t => {
  const { root, revision } = await depot(t);
  await assert.rejects(creerLecteurPreuvesPublication(join(root, "docs")).verifierDocument(doc, revision), /Racine Git/);
  await writeFile(join(root, ".git/shallow"), revision + "\n");
  await assert.rejects(creerLecteurPreuvesPublication(root).verifierDocument(doc, revision), /Historique/);
});

test("preuves publication : sources régulières archivées/courantes, cache stable et limites de chemins", async t => {
  const { root, git } = await depot(t), path = "catalogue/test/contenu.json";
  await mkdir(join(root, "catalogue/test/dossier"), { recursive: true });
  await writeFile(join(root, path), '{"texte":"source synthétique"}\n');
  await writeFile(join(root, "catalogue/test/dossier/fichier.txt"), "fixture");
  git("add", "catalogue"); git("commit", "-qm", "sources publiques synthétiques");
  const revision = git("rev-parse", "HEAD"), lecteur = creerLecteurPreuvesPublication(root);
  const archive = await lecteur.lireSourceArchive(path, revision);
  assert.equal(await lecteur.lireSourceCourante(path), archive);
  await writeFile(join(root, path), '{"texte":"modifié après lecture"}\n');
  assert.equal(await lecteur.lireSourceCourante(path), archive);
  for (const p of ["worker/secret.json", "catalogue-prive/test/contenu.json", "catalogue/../secret.json", "catalogue//test/contenu.json", "catalogue/test/dossier"]) {
    await assert.rejects(lecteur.lireSourceArchive(p, revision));
    await assert.rejects(lecteur.lireSourceCourante(p));
  }
  await writeFile(join(root, "catalogue/test/invalide.json"), Buffer.from([255]));
  await assert.rejects(lecteur.lireSourceCourante("catalogue/test/invalide.json"));
});

test("preuves publication : la section d'adoption lie un manifeste proposé archivé", async t => {
  const { root, git, revision } = await depot(t);
  const path = "experiences/publication.json";
  await mkdir(join(root, "experiences"));
  const proposition = { formatVersion: 1, sourceRevision: revision, adoption: { status: "proposed", source: doc }, entries: [] };
  await writeFile(join(root, path), JSON.stringify(proposition));
  git("add", path); git("commit", "-qm", "manifeste proposé de test");
  const revisionProposition = git("rev-parse", "HEAD");
  await writeFile(join(root, doc.path), "# Adoption\n\nManifeste S6 adopté : `"+ revisionProposition + "`.\n");
  git("add", doc.path); git("commit", "-qm", "preuve synthétique");
  const preuve = git("rev-parse", "HEAD");
  const lecteur = creerLecteurPreuvesPublication(root);
  await writeFile(join(root, path), "{}\n");
  await writeFile(join(root, doc.path), "# Adoption\n\nDocument courant sans référence.\n");
  assert.deepEqual(await lecteur.lirePropositionAdoptee(doc, preuve), { proposition, revisionProposition });
  await assert.rejects(lecteur.lirePropositionAdoptee(doc, revisionProposition), /sans référence exacte/);
});

test("preuves publication : une proposition de branche sœur ne peut pas être adoptée rétroactivement", async t => {
  const { root, git, revision } = await depot(t);
  const path = "experiences/publication.json";
  await mkdir(join(root, "experiences"));
  await writeFile(join(root, path), "{}\n");
  git("add", path); git("commit", "-qm", "proposition sur une autre branche");
  const proposition = git("rev-parse", "HEAD");
  await writeFile(join(root, doc.path), "# Adoption\n\nManifeste S6 adopté : `" + proposition + "`.\n");
  git("add", doc.path);
  const arbre = git("write-tree"), preuve = git("commit-tree", arbre, "-p", revision, "-m", "preuve sur une autre branche");
  const fusion = git("commit-tree", arbre, "-p", proposition, "-p", preuve, "-m", "deux parents");
  git("update-ref", "HEAD", fusion);
  await assert.rejects(creerLecteurPreuvesPublication(root).lirePropositionAdoptee(doc, preuve), /merge-base --is-ancestor/);
});
