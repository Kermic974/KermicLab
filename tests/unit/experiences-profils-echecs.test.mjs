import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { creerLecteurSources } from "../../scripts/lib/experiences-sources.mjs";
import { fenPrepareeValide, verifierEtapesEchecs } from "../../scripts/lib/experiences-profils-echecs-v1.mjs";
import { sourceHistoriqueConservee } from "../../scripts/lib/experiences-conservation.mjs";
import { seulementAjoutsAncresJSON, valeurAncreValide } from "../../scripts/lib/ancres-json.mjs";
import { appliquerCsp } from "../../scripts/lib/catalogue.mjs";
import { pageProgressionConservee } from "../../scripts/lib/experiences-conservation-progression.mjs";
import { indexerDonneesJSON } from "../../scripts/lib/experiences-adaptateurs.mjs";

const root = new URL("../../", import.meta.url), cwd = fileURLToPath(root), path = "catalogue/echecs/page.html";
const html = await readFile(new URL(path, root), "utf8");
const parcours = JSON.parse(html.match(/<script type="application\/json" id="parcours-echecs">([\s\S]*?)<\/script>/)[1]);
const lecons = parcours.grades.flatMap(g => g.lecons), exercices = lecons.flatMap(l => l.exercices);
const lecteur = creerLecteurSources(cwd), contexte = { id: "chess-runtime", version: 2 };
const ref = anchor => ({ path, format: "html", anchor });
const task = ex => ({ format: "action", prepared: { id: "chess-sequence", version: 1, sourceClosure: { ...contexte } },
  parameters: ref(ex.experienceId), prompt: ref(ex.experienceId + ":consigne"), expected: ref(ex.experienceId + ":etapes"),
  actions: ref("script:interface-echecs:function:adaptateurCoup"), hints: [ref(ex.experienceId + ":indice")], feedback: [ref(ex.experienceId + ":explication")] });

test("profil échecs : les 21 séquences réelles sont résolues sans exécuter de moteur", async () => {
  const coups = exercices.filter(e => e.type === "coup"); assert.equal(coups.length, 21);
  for (const ex of coups) {
    const preuve = await lecteur.profil(task(ex));
    assert.equal(preuve.id, "chess-sequence"); assert.equal(preuve.adoptionStatus, "proposed");
    assert.match(preuve.adapterSha256, /^[a-f0-9]{64}$/);
    assert.equal("correct" in preuve, false); assert.equal("score" in preuve, false);
    assert.equal(fenPrepareeValide(ex.fen), true);
  }
});

test("profil échecs : FEN, UCI, réponses adverses et critères fermés ; forme ne vaut pas légalité", () => {
  const ex = exercices.find(e => e.type === "coup");
  assert.equal(fenPrepareeValide(ex.fen), true);
  for (const fen of [ex.fen.replace(" w ", " x "), "8/8/8/8/8/8/8/8 w - - 0 1", ex.fen + " ", ex.fen.replace(" 0 1", " -1 0"), "9/8/8/8/8/8/8/K6k w - - 0 1"])
    assert.equal(fenPrepareeValide(fen), false);
  verifierEtapesEchecs([{ accepte: ["e2e4", "d2d4"], reponse: { e2e4: "e7e5", d2d4: "d7d5" } }, { but: "mat" }]);
  verifierEtapesEchecs([{ but: "mat", accepte: ["a1a2"] }]);
  for (const e of [[], [{}], [{ accepte: [] }], [{ accepte: ["e2e2"] }], [{ accepte: ["a7a8k"] }], [{ accepte: ["e2e4", "e2e4"] }], [{ but: "pat" }], [{ but: "mat", score: 1 }], [{ accepte: ["e2e4"], reponse: { a1a2: "e7e5" } }]])
    assert.throws(() => verifierEtapesEchecs(e));
});

test("profil échecs : refuse autre unité, contrôleur, fermeture et données d'occurrence", async () => {
  const ex = exercices.find(e => e.type === "coup");
  for (const modifier of [
    t => { t.prepared.version = 2; }, t => { t.prepared.sourceClosure = { id: "circle-runtime", version: 1 }; },
    t => { t.expected = ref(ex.experienceId + ":fen"); }, t => { t.actions = ref("script:interface-echecs:function:creerSaisie"); },
    t => { t.parameters = ref(lecons[0].experienceId); }, t => { t.studentAnswer = "e2e4"; },
    t => { t.hints = [t.expected]; }
  ]) { const t = task(ex); modifier(t); await assert.rejects(lecteur.profil(t)); }
});

test("identités échecs : clés locales exactes et page entière conservées, sans faux IDs v1", () => {
  assert.equal(lecons.length, 20); assert.equal(exercices.length, 37);
  assert.equal(new Set(exercices.map(e => e.experienceId)).size, 37);
  for (const l of lecons) for (const [i, e] of l.exercices.entries()) {
    assert.equal(e.legacyStorageId, `${l.id}/${i}`);
    assert.equal(valeurAncreValide("legacyStorageId", e.legacyStorageId), true);
    assert.equal(valeurAncreValide("legacyEventId", e.legacyStorageId), false);
    assert.equal(e.legacyEventId, undefined);
  }
  assert.equal(seulementAjoutsAncresJSON({ type: "qcm" }, { type: "qcm", legacyStorageId: "mat-tour/0" }), true);
  for (const cle of ["../secret/0", "mat-tour/-1", "mat-tour/01", "mat-tour/0\n", "mat-tour/0/autre"])
    assert.equal(valeurAncreValide("legacyStorageId", cle), false);
  const avant = execFileSync("git", ["show", "6f121846a91f8629616a7e64f7860d19fcc7442a:" + path], { cwd, encoding: "utf8" });
  const annote = execFileSync("git", ["show", "5e9b85a7a6a295ee8873d7109c2d176aa31d8800:" + path], { cwd, encoding: "utf8" });
  assert.equal(sourceHistoriqueConservee(path, avant, annote), true);
  const ancienModule = execFileSync("git", ["show", "6f121846a91f8629616a7e64f7860d19fcc7442a:gabarit/jeux/progression.js"], { cwd, encoding: "utf8" });
  const nouveauModule = execFileSync("git", ["show", "12446a6a13c501467fe7151b7055434289a0a6fa:gabarit/jeux/progression.js"], { cwd, encoding: "utf8" });
  assert.equal(pageProgressionConservee(path, avant, html, ancienModule, nouveauModule), true);
  assert.equal(pageProgressionConservee(path, avant, appliquerCsp(html.replace('etape.but === "mat"', 'etape.but === "pat"')), ancienModule, nouveauModule), false);
});

test("identités sources : les métadonnées locales sont validées même hors du profil de coups", () => {
  for (const cle of ["valeurs/01", "../secret/0", null, 1])
    assert.throws(() => indexerDonneesJSON({ experienceId: "question", type: "qcm", legacyStorageId: cle }), /Identité/);
  assert.equal(indexerDonneesJSON({ experienceId: "question", type: "qcm", legacyStorageId: "valeurs/0" }).size, 1);
});
