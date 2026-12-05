import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { creerVerificateurAssemblageCercle, releveAssemblageCercle } from "../../scripts/lib/experiences-assemblage-cercle.mjs";
import { creerFermeturesDepot } from "../../scripts/lib/experiences-fermetures-depot.mjs";
import { creerLecteurPreuvesPublication } from "../../scripts/lib/experiences-publication-preuves.mjs";

const root = new URL("../../", import.meta.url), cwd = fileURLToPath(root);
const preuve = JSON.parse(await readFile(new URL(releveAssemblageCercle, root), "utf8"));
const revisionHistorique = "6f121846a91f8629616a7e64f7860d19fcc7442a";
const lecteur = creerLecteurPreuvesPublication(cwd);
const fermeture = await creerFermeturesDepot(cwd).resoudre(preuve.sourceClosure);
const verifier = (surcharge = {}) => creerVerificateurAssemblageCercle({ revisionHistorique, lecteur: { ...lecteur, ...surcharge } });

test("assemblage cercle : 28 modules, entrées et livrables exacts depuis les vraies archives", async () => {
  const controle = verifier();
  assert.equal(fermeture.adoption.status, "proposed");
  assert.equal(await controle(fermeture), true);
  assert.equal(await controle({ ...fermeture, paths: [...fermeture.paths].reverse() }), true);
  await assert.rejects(controle({ ...fermeture, sourceRevision: revisionHistorique }), /divergents/);
  assert.equal(preuve.reproduction.command, "python3 scripts/build-standalone.py --check");
  assert.deepEqual(preuve.browserQualification.viewports, [1280, 360]);
  assert.ok(preuve.browserQualification.limitations.length > 0);
});

test("assemblage cercle : fermeture inconnue, chemin manquant ou doublon refusés", async () => {
  const controle = verifier();
  await assert.rejects(controle({ ...fermeture, reference: { ...fermeture.reference, version: 2 } }), /inconnue/);
  await assert.rejects(controle({ ...fermeture, paths: fermeture.paths.slice(1) }), /incomplet/);
  await assert.rejects(controle({ ...fermeture, paths: [...fermeture.paths.slice(1), fermeture.paths[1]] }), /incomplet/);
});

test("assemblage cercle : relevé courant divergent, inventaire incomplet ou sortie différente refusés", async () => {
  for (const [modifier, erreur] of [
    [r => r.inputs.pop(), /inventaire/],
    [r => { r.outputs[1].sha256LF = "a".repeat(64); }, /livrables/],
    [r => { r.sourceRevision = revisionHistorique; }, /incompatibles/]
  ]) {
    const alt = structuredClone(preuve);
    modifier(alt);
    const lireFichierAssemblageCercle = (path, r) => path === releveAssemblageCercle
      ? JSON.stringify(alt) : lecteur.lireFichierAssemblageCercle(path, r);
    await assert.rejects(verifier({ lireFichierAssemblageCercle })(fermeture), erreur);
  }
  const lireFichierAssemblageCercle = (path, r) => path === releveAssemblageCercle && !r
    ? JSON.stringify(preuve) : lecteur.lireFichierAssemblageCercle(path, r);
  await assert.rejects(verifier({ lireFichierAssemblageCercle })(fermeture), /relevé courant différent/);
});

test("assemblage cercle : dérive d'un module, du DOM, des styles ou d'un livrable refusée", async () => {
  for (const path of ["src/pedagogy/lessons.js", "src/index.template.html", "src/styles/app.css",
    "scripts/build-standalone.py", "index.html", "versions/v1.4/standalone.html"]) {
    const lireFichierAssemblageCercle = async (p, r) => {
      const texte = await lecteur.lireFichierAssemblageCercle(p, r);
      return p === path && !r ? texte + "\nDérive\n" : texte;
    };
    const lireSourceCourante = async p => {
      const texte = await lecteur.lireSourceCourante(p);
      return p === path ? texte + "\n// Dérive\n" : texte;
    };
    await assert.rejects(verifier({ lireFichierAssemblageCercle, lireSourceCourante })(fermeture),
      e => e.message.includes("courant différent") && e.message.includes(path));
  }
});

test("assemblage cercle : empreinte de l'archive et inventaire des traductions contrôlés", async () => {
  const lireFichierAssemblageCercle = async (path, r) => {
    const texte = await lecteur.lireFichierAssemblageCercle(path, r);
    return path === "web/i18n/fr.json" && r === fermeture.sourceRevision ? texte + "\n" : texte;
  };
  await assert.rejects(verifier({ lireFichierAssemblageCercle })(fermeture), /empreinte archivée différente.*fr\.json/);
  const listerTraductionsCercle = async r => r ? lecteur.listerTraductionsCercle(r)
    : [...await lecteur.listerTraductionsCercle(), "web/i18n/es.json"].sort();
  await assert.rejects(verifier({ listerTraductionsCercle })(fermeture), /ensemble des traductions/);
  await assert.rejects(lecteur.lireFichierAssemblageCercle("web/app.js"), /hors de l'assemblage/);
  await assert.rejects(lecteur.lireSourceCourante("web/i18n/fr.json"), /publique interdit/);
});

test("assemblage cercle : seules les deux clés consommées et leur ordre lient les traductions courantes", async () => {
  const variantes = modifier => verifier({ async lireFichierAssemblageCercle(path, r) {
    const texte = await lecteur.lireFichierAssemblageCercle(path, r);
    return path === "web/i18n/fr.json" && !r ? JSON.stringify(modifier(JSON.parse(texte))) : texte;
  } })(fermeture);
  assert.equal(await variantes(t => ({ ...t, exempleHorsAssemblage: "Ajout indépendant" })), true);
  await assert.rejects(variantes(t => ({ ...t, ideeAction: "Modification consommée" })), /traductions consommées différentes/);
  await assert.rejects(variantes(t => {
    delete t.ideeAction;
    return t;
  }), /traduction consommée absente/);
  await assert.rejects(variantes(t => Object.fromEntries(Object.entries(t).reverse())), /traductions consommées différentes/);
});
