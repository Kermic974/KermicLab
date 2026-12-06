import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { lireLabosPublies } from "../../scripts/lib/labs-publication.mjs";
import { FICHIER_RELEVE_PUBLIC, rapprocherPerimetres } from "../../scripts/lib/releve-perimetre-public.mjs";

const racine = fileURLToPath(new URL("../../", import.meta.url));
const lire = chemin => readFile(new URL(`../../${chemin}`, import.meta.url), "utf8");
const sha = texte => createHash("sha256").update(texte.replace(/\r\n/g, "\n"), "utf8").digest("hex");
const source = (path, texte = path) => ({ path, sha256LF: sha(texte) });
const fiche = (id, version = "1.0.0", sources = [source(`catalogue/${id}/fiche.md`)]) => ({ kind: "fiche", id, version, sources });

test("rapprochement public : source modifiée, nouvelle version, arrivée et retrait ont des preuves distinctes", () => {
  const annexe = { entries: [fiche("retrait"), fiche("version"), fiche("conservee"), fiche("contenu")] };
  const actuel = [fiche("contenu", "1.0.0", [source("catalogue/contenu/fiche.md", "évolué")]), fiche("version", "1.0.1"),
    fiche("conservee"), { ...fiche("conservee"), kind: "lab" }];
  const releve = rapprocherPerimetres(annexe, actuel);
  assert.deepEqual(releve.compteurs, { historique: 4, construit: 4, inchange: 1, evolue: 2, ajoute: 1, retire: 1 });
  assert.deepEqual(releve.entrees.map(({ kind, id, etat }) => [`${kind}:${id}`, etat]), [
    ["fiche:conservee", "inchange"], ["fiche:contenu", "evolue"], ["fiche:retrait", "retire"], ["fiche:version", "evolue"], ["lab:conservee", "ajoute"]
  ]);
  assert.deepEqual(releve.entrees[1].sourcesModifiees, ["catalogue/contenu/fiche.md"]);
  assert.equal(releve.entrees[2].construit, null);
  assert.deepEqual(releve.entrees[3].sourcesModifiees, []);
  assert.equal(releve.entrees[4].historique, null);
  assert.deepEqual(rapprocherPerimetres({ entries: annexe.entries.toReversed() }, actuel.toReversed()), releve);
  assert.throws(() => rapprocherPerimetres(annexe, [...actuel, actuel[0]]), /dupliquée/);
});

test("build public : inventaire issu des artefacts actuels, lanceurs séparés des unités de couverture", async () => {
  const [rapport, annexe, labos, redirections] = await Promise.all([
    lire(FICHIER_RELEVE_PUBLIC).then(JSON.parse), lire("experiences/perimetre-migration-v1.json").then(JSON.parse),
    lireLabosPublies(racine), lire("dist/_redirects")
  ]);
  const fiches = rapport.entrees.filter(({ kind, construit }) => kind === "fiche" && construit);
  const labs = rapport.entrees.filter(({ kind, construit }) => kind === "lab" && construit);
  assert.equal(rapport.annexe.revision, annexe.sourceRevision);
  assert.equal(rapport.compteurs.historique, annexe.entries.length);
  assert.equal(rapport.compteurs.construit, fiches.length + labs.length);
  assert.equal(rapport.entrees.length, rapport.compteurs.construit + rapport.compteurs.retire);
  assert.deepEqual(labs.map(({ id }) => id), labos.map(({ id }) => id).sort());
  for (const { id, construit } of labs) {
    const labo = labos.find(l => l.id === id);
    assert.equal(construit.adresseDirecte, `/${labo.url}`);
    assert.equal(construit.routes[0].fichier, `dist/${labo.chemin}index.html`);
    assert.equal(construit.routes[0].sha256LF, sha(await lire(construit.routes[0].fichier)));
    assert.ok(construit.sources.some(({ path }) => path === labo.source));
  }
  const cercle = labs.find(({ id }) => id === "cercle");
  assert.equal(cercle.etat, "ajoute");
  assert.deepEqual(cercle.construit.rattachementHistorique, { kind: "fiche", id: "trigo-cercle" });
  assert.ok(cercle.construit.adressesSecondaires.includes("/#labs/cercle?mode=learn"));
  assert.equal(rapport.surfaces.lanceur.route, "/#labs");
  for (const { route, destination, statutHttp } of rapport.surfaces.redirections) {
    assert.ok(redirections.includes(`${route} ${destination} ${statutHttp}`));
  }
  assert.ok(rapport.surfaces.redirections.some(({ nature, route }) => nature === "ancien-lanceur" && route === "/labs/experiences"));
  assert.ok(rapport.surfaces.redirections.some(({ route, destination }) => route === "/labs/experiences/titrage-v5" && destination === "/#labs/titrage"));
  assert.ok(rapport.entrees.every(ligne => !JSON.stringify(ligne).includes("catalogue-prive")));
});
