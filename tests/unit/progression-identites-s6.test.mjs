import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { moduleProgressionConserve, pageProgressionConservee } from "../../scripts/lib/experiences-conservation-progression.mjs";
import { appliquerCsp } from "../../scripts/lib/catalogue.mjs";

const root = new URL("../../", import.meta.url), cwd = fileURLToPath(root);
const source = await readFile(new URL("gabarit/jeux/progression.js", root), "utf8");
const historique = execFileSync("git", ["show", "6f121846a91f8629616a7e64f7860d19fcc7442a:gabarit/jeux/progression.js"], { cwd, encoding: "utf8" });
const charger = code => vm.runInNewContext(code + "\nProgressionJeux", { Math, Object, Array, Set, Map, Number, String, Error, Date, JSON });
const G = charger(source), ancien = charger(historique);
const html = await readFile(new URL("catalogue/echecs/page.html", root), "utf8");
const P = JSON.parse(html.match(/<script type="application\/json" id="parcours-echecs">([\s\S]*?)<\/script>/)[1]);
const local = x => JSON.parse(JSON.stringify(x));

test("identités S6 : les 37 clés de cartes et le format V0 restent inchangés", () => {
  const avant = ancien.creer(P), apres = G.creer(P);
  assert.deepEqual([...apres.exercices.keys()], [...avant.exercices.keys()]);
  const brut = { ...local(avant.etatInitial()), xp: 70, lecons: { valeurs: { etoiles: 3, jour: "2026-11-20" } }, cartes: { "valeurs/1": { boite: 2, prochaine: "2026-11-26" } } };
  assert.deepEqual(local(apres.normaliser(brut)), local(avant.normaliser(brut)));
});

test("identités S6 : après inversion, une carte reste attachée à son exercice original", () => {
  const p = structuredClone(P), lecon = p.grades[0].lecons[0], attendu = lecon.exercices[1].experienceId;
  lecon.exercices.reverse();
  const api = G.creer(p);
  assert.equal(api.exercices.get("valeurs/1").exo.experienceId, attendu);
  assert.equal(G.exoId(lecon, 0), "valeurs/1");
  const brut = { cartes: { "valeurs/1": { boite: 2, prochaine: "2026-11-26" } } };
  assert.deepEqual(local(api.normaliser(brut).cartes), brut.cartes);
});

test("identités S6 : clés mal formées et collisions avec le repli sont refusées", () => {
  for (const cle of ["../secret/0", "valeurs/01", "valeurs/-1", "valeurs/0\n", null]) {
    const p = structuredClone(P); p.grades[0].lecons[0].exercices[0].legacyStorageId = cle;
    assert.throws(() => G.creer(p), /invalide/);
  }
  const p = structuredClone(P), l = p.grades[0].lecons[0];
  l.exercices[0].legacyStorageId = "valeurs/1"; delete l.exercices[1].legacyStorageId;
  assert.throws(() => G.creer(p), /dupliquée/);
  const sansAncres = structuredClone(P);
  for (const g of sansAncres.grades) for (const lecon of g.lecons) for (const ex of lecon.exercices) delete ex.legacyStorageId;
  assert.deepEqual([...G.creer(sansAncres).exercices.keys()], [...ancien.creer(sansAncres).exercices.keys()]);
});

test("identités S6 : seules la résolution des clés et la garde de collision changent dans le module", () => {
  assert.equal(moduleProgressionConserve(historique, source), true);
  assert.equal(moduleProgressionConserve(historique, source.replace("parfait: 20", "parfait: 40")), false);
  assert.equal(moduleProgressionConserve(historique, source.replace("return id ??", "return autre ??")), false);
});

test("identités S6 : six copies de pages conservées et repli V0 identique hors échecs", async () => {
  for (const jeu of ["belote", "demineur", "echecs", "mots-fleches", "pendu", "poker-texas-holdem"]) {
    const path = `catalogue/${jeu}/page.html`;
    const avant = execFileSync("git", ["show", "6f121846a91f8629616a7e64f7860d19fcc7442a:" + path], { cwd, encoding: "utf8", maxBuffer: 8 * 1024 * 1024 });
    const apres = await readFile(new URL(path, root), "utf8");
    assert.equal(pageProgressionConservee(path, avant, apres, historique, source), true, jeu);
    const parcours = [...apres.matchAll(/<script\b[^>]*type="application\/json"[^>]*>([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1])).find(p => Array.isArray(p.grades));
    assert.ok(parcours, jeu);
    assert.deepEqual([...G.creer(parcours).exercices.keys()], [...ancien.creer(parcours).exercices.keys()], jeu);
  }
  const path = "catalogue/echecs/page.html", avant = execFileSync("git", ["show", "6f121846a91f8629616a7e64f7860d19fcc7442a:" + path], { cwd, encoding: "utf8" });
  assert.equal(pageProgressionConservee(path, avant, appliquerCsp(html.replace('etape.but === "mat"', 'etape.but === "pat"')), historique, source), false);
});
