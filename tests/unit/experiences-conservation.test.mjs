import { test } from "node:test";
import assert from "node:assert/strict";
import { sourceHistoriqueConservee } from "../../scripts/lib/experiences-conservation.mjs";
import { seulementAjoutsAncresJSON } from "../../scripts/lib/ancres-json.mjs";
import { appliquerCsp } from "../../scripts/lib/catalogue.mjs";
import { verifierEvolutions } from "../../scripts/verifier-versions.mjs";
import { readFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { indexerJavaScript } from "../../scripts/lib/experiences-adaptateurs.mjs";
import { pageProgressionConservee } from "../../scripts/lib/experiences-conservation-progression.mjs";

test("migration S6 : les seules additions JSON autorisées ne changent ni question, réponse, ordre ni ancre existante", () => {
  const avant = { exercices: [{ question: "Combien ?", reponse: 2 }, { question: "Ensuite ?", reponse: 3 }] };
  const apres = structuredClone(avant);
  apres.exercices[0].experienceId = "question-deux";
  apres.exercices[0].legacyEventId = "app-1";
  assert.equal(seulementAjoutsAncresJSON(avant, apres), true);
  for (const modifier of [
    c => { c.exercices[0].reponse = 4; }, c => { c.exercices.reverse(); },
    c => { c.exercices[0].question = "Nouvelle question"; }, c => { c.nouveau = "texte"; },
    c => { c.exercices[0].experienceId = "ancre invalide"; }
  ]) {
    const c = structuredClone(apres); modifier(c);
    assert.equal(seulementAjoutsAncresJSON(avant, c), false);
  }
  const changement = structuredClone(apres); changement.exercices[0].experienceId = "autre";
  assert.equal(seulementAjoutsAncresJSON(apres, changement), false);
  assert.equal(sourceHistoriqueConservee("catalogue/x/contenu.json", JSON.stringify(avant), JSON.stringify(apres)), true);
});

test("migration S6 : ancrage initial archivé et raccordement des clés d'échecs explicitement séparés", async () => {
  const cwd = fileURLToPath(new URL("../../", import.meta.url));
  const path = "catalogue/echecs/page.html";
  const avant = execFileSync("git", ["show", "6f121846a91f8629616a7e64f7860d19fcc7442a:" + path], { cwd, encoding: "utf8" });
  const apres = await readFile(new URL("../../" + path, import.meta.url), "utf8");
  const ancrage = execFileSync("git", ["show", "5e9b85a7a6a295ee8873d7109c2d176aa31d8800:" + path], { cwd, encoding: "utf8" });
  assert.equal(sourceHistoriqueConservee(path, avant, ancrage), true);
  const ancienModule = execFileSync("git", ["show", "6f121846a91f8629616a7e64f7860d19fcc7442a:gabarit/jeux/progression.js"], { cwd, encoding: "utf8" });
  const nouveauModule = await readFile(new URL("../../gabarit/jeux/progression.js", import.meta.url), "utf8");
  assert.equal(pageProgressionConservee(path, avant, apres, ancienModule, nouveauModule), true);
});

test("migration S6 : le lab solaire conserve le code courant, y compris les jalons, et garde sa provenance historique", async () => {
  const cwd = fileURLToPath(new URL("../../", import.meta.url));
  const path = "Sample/lab/systeme-solaire.html";
  const avant = execFileSync("git", ["show", "6f121846a91f8629616a7e64f7860d19fcc7442a:" + path], { cwd, encoding: "utf8" });
  const avecJalons = execFileSync("git", ["show", "18ec61930b881ca1e2084b6ddad74526c87ff26f:" + path], { cwd, encoding: "utf8" });
  const apres = await readFile(new URL("../../" + path, import.meta.url), "utf8");
  assert.equal(sourceHistoriqueConservee(path, avecJalons, apres), true);
  assert.equal(sourceHistoriqueConservee(path, avant, apres), false, "les jalons sont une évolution réelle de la source");
  assert.equal(sourceHistoriqueConservee(path, avecJalons, appliquerCsp(apres.replace("    transmettreJalon(id);\n", ""))), false);
});

test("migration S6 : les textes révisés sur main et les ancres existantes sont conservés", async () => {
  const cwd = fileURLToPath(new URL("../../", import.meta.url));
  for (const id of ["pythagore", "adn-et-division-cellulaire"]) {
    const path = `catalogue/${id}/contenu.json`;
    const lireGit = ref => execFileSync("git", ["show", ref + ":" + path], { cwd, encoding: "utf8" });
    const courant = await readFile(new URL("../../" + path, import.meta.url), "utf8");
    assert.equal(sourceHistoriqueConservee(path, lireGit("fe32052bb5c3c8d8a164c3c4f42f71b377e93150"), courant), true, id);
    assert.equal(sourceHistoriqueConservee(path, lireGit("6f121846a91f8629616a7e64f7860d19fcc7442a"), courant), false, id);
    const avant = JSON.parse(lireGit("8e09e4cfa4da09b2c981369401e5ac088ea88f08")), apres = JSON.parse(courant);
    assert.deepEqual(apres.situation.etapes.map(e => [e.experienceId, e.legacyEventId]), avant.situation.etapes.map(e => [e.experienceId, e.legacyEventId]), id);
  }
});

test("migration S6 : les huit leçons du cercle gardent leurs textes, paramètres et prédicats", async () => {
  const cwd = fileURLToPath(new URL("../../", import.meta.url));
  const path = "src/pedagogy/lessons.js";
  const avant = execFileSync("git", ["show", "6f121846a91f8629616a7e64f7860d19fcc7442a:" + path], { cwd, encoding: "utf8" });
  const apres = await readFile(new URL("../../" + path, import.meta.url), "utf8");
  assert.equal(sourceHistoriqueConservee(path, avant, apres), true);
  const unites = [...indexerJavaScript(apres).values()].filter(v => typeof v?.experienceId === "string");
  assert.equal(unites.length, 8);
  assert.equal(new Set(unites.map(u => u.experienceId)).size, 8);
  assert.ok(unites.every(u => typeof u.task === "string" && u.check.preparedExpression.kind === "FunctionExpression"));
});

test("migration S6 : une annotation JS conserve l'AST, pas un changement de fonction ou de dépendance", () => {
  const a = "const limite=1; const lecon={title:'Le cercle',check:c=>c.x<limite};";
  const b = a.replace("title:", "experienceId:'lecon-cercle',title:");
  assert.equal(sourceHistoriqueConservee("src/pedagogy/lessons.js", a, b), true);
  for (const c of [b.replace("limite=1", "limite=2"), b.replace("c.x<limite", "c.x>limite"), b + "lancer();"])
    assert.equal(sourceHistoriqueConservee("src/pedagogy/lessons.js", a, c), false);
});

test("migration S6 : HTML et CSP restent identiques sauf les ancres et hashes recalculés", () => {
  const a = appliquerCsp(`<html><head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src HASH; connect-src 'none'"></head><body><p id="texte">Le cercle</p><script>const lecon={title:'Cercle'};</script></body></html>`);
  const b = appliquerCsp(a.replace('id="texte"', 'id="texte" data-experience-id="intro"').replace("title:", "experienceId:'lecon-cercle',title:"));
  assert.equal(sourceHistoriqueConservee("catalogue/x/page.html", a, b), true);
  for (const c of [b.replace("Le cercle", "Autre texte"), b.replace("connect-src 'none'", "connect-src https:"),
    b.replace(/script-src [^;]*/, "script-src 'unsafe-inline'"), b.replace("title:'Cercle'", "title:'Autre'")])
    assert.equal(sourceHistoriqueConservee("catalogue/x/page.html", a, c), false);
});

test("versions S6 : l'exception technique n'autorise aucun changement pédagogique sans version", () => {
  const base = JSON.stringify({ exercices: [{ question: "Deux ?", reponse: 2 }] });
  const ancre = JSON.stringify({ exercices: [{ question: "Deux ?", reponse: 2, experienceId: "deux" }] });
  const verifier = courant => verifierEvolutions({ modifies: ["catalogue/x/contenu.json"], lire: (ref, chemin) =>
    chemin.endsWith("fiche.md") ? "version: 1.0.0\n" : ref === "base" ? base : courant });
  assert.deepEqual(verifier(ancre), []);
  assert.equal(verifier(ancre.replace('"reponse":2', '"reponse":3')).length, 1);
});
