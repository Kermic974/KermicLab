import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { extraireUnitesGabarit, releverUnitesGabarit } from "../../scripts/relever-unites-gabarit.mjs";
import { FICHIER_RELEVE_PUBLIC } from "../../scripts/lib/releve-perimetre-public.mjs";

const source = "catalogue/test/contenu.json", revision = "a".repeat(40);
const qcm = { type: "qcm", choix: ["3", "4"], bonne: 1, question: "Deux plus deux ?", explication: "Quatre." };
const nombre = { type: "nombre", question: "Un plus un ?", reponse: 2, indices: ["Démarrer à un"], solution: "Deux." };
const experience = { id: "experience.maths.test-application", version: 2 };
const chiffres = { id: "experience.maths.test-etape", version: 1 };
const contenu = () => ({
  titresOnglets: { explication: "Notice" }, intro: "Courte notice de fixture.",
  niveaux: [
    { titre: "Début", niveau: "intuition", paragraphes: ["Lire.", "Comprendre."], aRetenir: "Sommer.",
      exemple: { titre: "Exemple", etapes: ["Un", "Deux"] } },
    { titre: "Pratique", niveau: "scolaire", paragraphes: ["Observer."] }
  ],
  memo: { intro: "Rappel", formules: [{ titre: "Addition", formule: "a + b", explication: "Somme" }], pointsCles: ["Relire"] },
  application: { intro: "Entraînement.", figure: { type: "fraction", numerateur: 2, denominateur: 3 },
    exercices: [{ ...qcm, experienceId: experience.id, legacyEventId: "app-test" }, nombre, qcm] },
  situation: { titre: "Défi", histoire: ["Voici la consigne"], conclusion: "Terminé.",
    etapes: [{ ...nombre, experienceId: chiffres.id, legacyEventId: "defi-test" }, qcm] }
});

async function fixture(t) {
  const tmp = await realpath(tmpdir()), racine = await mkdtemp(join(tmp, "s6-unites-"));
  t.after(() => {
    const chemin = resolve(racine);
    assert.ok(dirname(chemin) === tmp && basename(chemin).startsWith("s6-unites-"));
    return rm(chemin, { recursive: true, force: true });
  });
  async function ecrire(path, objet) {
    const fichier = join(racine, path), texte = JSON.stringify(objet) + "\n";
    await mkdir(dirname(fichier), { recursive: true });
    await writeFile(fichier, texte);
    return createHash("sha256").update(texte).digest("hex");
  }
  const c = contenu();
  const sha256LF = await ecrire(source, c);
  const fiche = { id: "test", kind: "fiche", construit: { id: "test", kind: "fiche", discipline: "maths", version: "1.0.0",
    sources: [{ path: source, sha256LF }] } };
  const releve = { formatVersion: 1, annexe: { revision }, entrees: [fiche, { id: "retiree", kind: "fiche", construit: null },
    { id: "manuelle", kind: "fiche", construit: { id: "manuelle", kind: "fiche", sources: [{ path: "catalogue/manuelle/page.html" }] } },
    { id: "labo", kind: "lab", construit: { id: "labo", kind: "lab", sources: [] } }] };
  await ecrire(FICHIER_RELEVE_PUBLIC, releve);
  const cible = "microskill.maths.test";
  const unites = [
    { experience, part: "application.exercice", legacyEventId: "app-test" },
    { experience: chiffres, part: "situation.etape", legacyEventId: "defi-test", s7TargetGap: true }
  ].map(u => ({ ...u, slug: "test", targets: [cible], sources: [{ path: source, anchor: u.experience.id, format: "catalogue-json" }] }));
  await ecrire("docs/experiences/inventaire-pilote-json-s6.json", { sourceRevision: revision, units: unites });
  for (const u of unites) {
    await ecrire("experiences/objets/pilote/" + u.experience.id + ".json", { ...u.experience, status: "review", sources: u.sources, targets: u.targets,
      provenance: { migration: { slug: "test" } } });
  }
  const selection = { id: "evaluation.maths.test", version: 1, type: "evaluation", status: "draft",
    criteria: [{ id: "reponse", unit: experience, bindings: [{ target: { id: cible, version: 1 }, relation: "direct" }] }] };
  await ecrire("evaluations/objets/test.json", selection);
  await ecrire("evaluations/objets/autre-version.json", { ...selection, id: "evaluation.maths.ancienne",
    criteria: [{ ...selection.criteria[0], unit: { ...experience, version: 1 } }] });
  return { racine, ecrire, c, releve };
}

test("relevé du gabarit : champs rendus par niveau, exemple, mémo, figure et parcours", () => {
  const unites = extraireUnitesGabarit(contenu(), source), champs = unites.flatMap(u => u.champs);
  for (const p of ["/intro", "/niveaux/0/paragraphes/1", "/niveaux/0/exemple/etapes/1", "/niveaux/0/aRetenir",
    "/memo/formules/0/explication", "/memo/pointsCles/0", "/application/intro", "/application/figure/numerateur",
    "/application/exercices/0/bonne", "/situation/histoire/0", "/situation/etapes/0/indices/0", "/situation/conclusion"])
    assert.ok(champs.includes(p), p);
  const ancre = unites.find(u => u.ancreSource === experience.id);
  assert.equal(ancre.legacyEventIdDeclare, "app-test");
  assert.ok(unites.filter(u => u.format).filter(u => !u.ancreSource).every(u => !Object.hasOwn(u, "legacyEventIdDeclare")));
  assert.equal(unites.some(u => u.partie === "self-test" || u.experience), false);
  const c = contenu();
  c.niveaux[0].experienceId = experience.id;
  assert.throws(() => extraireUnitesGabarit(c, source), /ancre source invalide ou dupliquée/);
});

test("relevé du gabarit : seules les sources construites et les références S6/S7 exactes sont rapprochées", async t => {
  const f = await fixture(t), rapport = await releverUnitesGabarit(f.racine);
  assert.deepEqual(await releverUnitesGabarit(f.racine), rapport);
  assert.equal(rapport.compteurs.fiches, 1);
  assert.equal(rapport.compteurs.unitesPilotes, 2);
  assert.equal(rapport.compteurs.exercices, 5);
  assert.deepEqual(rapport.compteurs.diagnosticS7, {
    "criteres-declares-a-qualifier": 1, "experience-s6-a-rapprocher": 3, "cible-manquante-inventoriee": 1
  });
  const exercices = rapport.fiches[0].unites.filter(u => u.format), declarations = exercices[0].diagnosticS7.declarations;
  assert.deepEqual(exercices[0].experience, experience);
  assert.equal(declarations.length, 1);
  assert.deepEqual(declarations[0].definition, { id: "evaluation.maths.test", version: 1 });
  assert.equal(declarations[0].statutDeclare, "draft");
  assert.equal(exercices[1].experience, undefined);
});

test("relevé du gabarit : source modifiée après build et ancre pilote perdue refusées", async t => {
  const f = await fixture(t);
  f.c.application.exercices[0].question = "Autre version du texte.";
  await f.ecrire(source, f.c);
  await assert.rejects(releverUnitesGabarit(f.racine), /contenu différent de celui du dernier build/);
  delete f.c.application.exercices[0].experienceId;
  f.releve.entrees[0].construit.sources[0].sha256LF = await f.ecrire(source, f.c);
  await f.ecrire(FICHIER_RELEVE_PUBLIC, f.releve);
  await assert.rejects(releverUnitesGabarit(f.racine), /ancre pilote absente/);
});
