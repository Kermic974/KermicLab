import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { creerVerificateurConservationPublication, conserverSourcePublication } from "../../scripts/lib/experiences-publication-conservation.mjs";
import { creerLecteurPreuvesPublication } from "../../scripts/lib/experiences-publication-preuves.mjs";
import { appliquerCsp } from "../../scripts/lib/catalogue.mjs";

const revision = "a".repeat(40), path = "catalogue/test/contenu.json";
const ancien = JSON.stringify({ exercices: [{ question: "Combien ?", reponse: 2 }] });
const courant = JSON.stringify({ exercices: [{ experienceId: "question-deux", question: "Combien ?", reponse: 2 }] });
const sha = s => createHash("sha256").update(s).digest("hex");
function fixture() {
  const archives = new Map([[path, ancien]]), actuels = new Map([[path, courant]]);
  const lecteur = { lireSourceArchive: async p => { assert.ok(archives.has(p)); return archives.get(p); }, lireSourceCourante: async p => { assert.ok(actuels.has(p)); return actuels.get(p); } };
  return { archives, actuels, lecteur,
    entree: { id: "test", sources: [{ path, sha256LF: sha(ancien) }] },
    objet: { sources: [{ path, anchor: "question-deux", format: "catalogue-json" }], provenance: { type: "legacy-v0", migration: { slug: "test", revision, sourcePaths: [path] } } } };
}

test("conservation publication : comparaison réelle, pas une empreinte déclarée par l'objet", async () => {
  const x = fixture(), verifier = creerVerificateurConservationPublication({ revisionHistorique: revision, lecteur: x.lecteur });
  assert.equal(await verifier({ objet: x.objet, entreeHistorique: x.entree, fermeture: null }), true);
  const y = fixture(); y.actuels.set(path, courant.replace('"reponse":2', '"reponse":3'));
  await assert.rejects(creerVerificateurConservationPublication({ revisionHistorique: revision, lecteur: y.lecteur })({ objet: y.objet, entreeHistorique: y.entree }), /contenu ou règle/);
});

test("conservation publication : archive, slug, révision et références doivent appartenir au périmètre", async () => {
  for (const changer of [
    x => { x.entree.sources[0].sha256LF = "b".repeat(64); },
    x => { x.objet.provenance.migration.slug = "autre"; },
    x => { x.objet.provenance.migration.revision = "b".repeat(40); },
    x => { x.objet.sources[0].path = "catalogue/autre/contenu.json"; },
    x => { x.objet.provenance.migration.sourcePaths.push("catalogue/autre/contenu.json"); }
  ]) { const x = fixture(); changer(x); await assert.rejects(creerVerificateurConservationPublication({ revisionHistorique: revision, lecteur: x.lecteur })({ objet: x.objet, entreeHistorique: x.entree }), /Compatibilité S6/); }
});

test("conservation publication : adoption de fermeture et assemblage sont deux contrôles distincts", async () => {
  const x = fixture(); x.objet.sourceClosure = { id: "fixture-runtime", version: 1 };
  const f = { reference: { ...x.objet.sourceClosure }, kind: "es-modules", lifecycle: "current", paths: [path], adoption: { status: "adopted" } };
  const appel = { objet: x.objet, entreeHistorique: x.entree, fermeture: f };
  for (const verifierAssemblage of [undefined, async () => false])
    await assert.rejects(creerVerificateurConservationPublication({ revisionHistorique: revision, lecteur: x.lecteur, verifierAssemblage })(appel), /assemblage/i);
  assert.equal(await creerVerificateurConservationPublication({ revisionHistorique: revision, lecteur: x.lecteur, verifierAssemblage: async () => true })(appel), true);
  f.adoption.status = "proposed";
  await assert.rejects(creerVerificateurConservationPublication({ revisionHistorique: revision, lecteur: x.lecteur, verifierAssemblage: async () => true })(appel), /adoptée/);
});

test("conservation publication : l'annexe historique refuse les trois sources révisées sur main", async () => {
  const root = new URL("../../", import.meta.url), cwd = fileURLToPath(root);
  const perimetre = JSON.parse(await readFile(new URL("experiences/perimetre-migration-v1.json", root), "utf8"));
  const lecteur = creerLecteurPreuvesPublication(cwd), verifier = creerVerificateurConservationPublication({ revisionHistorique: perimetre.sourceRevision, lecteur });
  const noms = await readdir(new URL("experiences/objets/pilote/", root));
  const sourcesRevisees = new Map([
    ["pythagore", "catalogue/pythagore/fiche.md"],
    ["adn-et-division-cellulaire", "catalogue/adn-et-division-cellulaire/fiche.md"],
    ["systeme-solaire", "Sample/lab/systeme-solaire.html"]
  ]);
  const refus = new Map();
  const revisionReference = "fe32052bb5c3c8d8a164c3c4f42f71b377e93150";
  let compatibles = 0;
  for (const nom of noms.filter(n => n.endsWith(".json"))) {
    const objet = JSON.parse(await readFile(new URL("experiences/objets/pilote/" + nom, root), "utf8"));
    if (objet.sourceClosure) continue;
    const entree = perimetre.entries.find(e => e.id === objet.provenance.migration.slug);
    const resultat = verifier({ objet, entreeHistorique: entree, fermeture: null });
    const revue = sourcesRevisees.get(entree.id);
    if (revue) {
      await assert.rejects(resultat, { message: "Compatibilité S6 : contenu ou règle modifiés : " + revue }, objet.id);
      assert.equal(await verifier({ objet, entreeHistorique: entree, fermeture: null, revisionReference }), true, objet.id);
      refus.set(entree.id, (refus.get(entree.id) ?? 0) + 1);
    } else {
      assert.equal(await resultat, true, objet.id);
      compatibles++;
    }
  }
  assert.equal(compatibles, 78);
  assert.deepEqual(Object.fromEntries(refus), { pythagore: 23, "adn-et-division-cellulaire": 15, "systeme-solaire": 46 });
});

test("conservation publication : raccordements bornés des pages réelles, aucune règle modifiée masquée", async () => {
  const cwd = fileURLToPath(new URL("../../", import.meta.url)), lecteur = creerLecteurPreuvesPublication(cwd), baseline = "6f121846a91f8629616a7e64f7860d19fcc7442a";
  const progression = async () => ({ avant: await lecteur.lireSourceArchive("gabarit/jeux/progression.js", baseline), apres: await lecteur.lireSourceCourante("gabarit/jeux/progression.js") });
  for (const p of ["catalogue/trigo-cercle/page.html", "catalogue/echecs/page.html", "catalogue/2048/page.html", "src/ui/main.js"]) {
    const avant = await lecteur.lireSourceArchive(p, baseline), apres = await lecteur.lireSourceCourante(p);
    assert.equal(await conserverSourcePublication(p, avant, apres, progression), true, p);
  }
  const p = "catalogue/trigo-cercle/page.html", avant = await lecteur.lireSourceArchive(p, baseline), apres = await lecteur.lireSourceCourante(p);
  const modifie = appliquerCsp(apres.replace('libelle: "30°"', 'libelle: "31°"'));
  assert.notEqual(modifie, apres);
  assert.equal(await conserverSourcePublication(p, avant, modifie, progression), false);
});
