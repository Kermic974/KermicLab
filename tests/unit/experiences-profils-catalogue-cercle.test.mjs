import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { readFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { creerLecteurSources, preparerSources } from "../../scripts/lib/experiences-sources.mjs";
import { sourceHistoriqueConservee } from "../../scripts/lib/experiences-conservation.mjs";
import { sourceCercleCatalogueConservee } from "../../scripts/lib/experiences-conservation-cercle-catalogue.mjs";
import { appliquerCsp } from "../../scripts/lib/catalogue.mjs";
import { chargerSchemasExperiences } from "../../scripts/lib/experiences-structure.mjs";
import { parse as parseHTML } from "parse5";
import { parse as parseJS } from "acorn";

const root = new URL("../../", import.meta.url), cwd = fileURLToPath(root), path = "catalogue/trigo-cercle/page.html";
const lecteur = creerLecteurSources(cwd), context = { id: "catalogue-circle-runtime", version: 2 };
const ref = anchor => ({ path, format: "html", anchor });
const controle = ref("catalogue-cercle-controle-mise-en-situation:rendu");
const task = i => ({ format: "action", prepared: { id: "catalogue-circle-placement", version: 1, sourceClosure: { ...context } },
  prompt: ref(`catalogue-cercle-defi-${i}:libelle`), parameters: ref(`catalogue-cercle-defi-${i}`), expected: controle, actions: controle, feedback: [controle] });

test("cercle catalogue : dix défis réels et leurs règles résolus sans calculer leurs angles", async () => {
  for (let i = 1; i <= 10; i++) {
    const t = task(i), preuve = await lecteur.profil(t), unite = await lecteur.source(t.parameters, context);
    assert.equal(preuve.id, "catalogue-circle-placement");
    assert.equal(preuve.adoptionStatus, "proposed");
    assert.match(preuve.adapterSha256, /^[a-f0-9]{64}$/);
    assert.equal(unite.legacyEventId, `defi-${i}`);
    assert.equal(typeof unite.rad, "object");
    assert.equal(typeof await lecteur.source(t.prompt, context), "string");
  }
});

test("cercle catalogue : absence de substitution par le moteur autonome ou un autre contrôleur", async () => {
  for (const modifier of [
    t => { t.prepared.sourceClosure = { id: "circle-runtime", version: 1 }; },
    t => { t.expected = ref("catalogue-cercle-controle-application:rendu"); },
    t => { t.prompt = task(2).prompt; },
    t => { t.parameters = ref("catalogue-cercle-defi-11"); },
    t => { t.prepared.version = 2; },
    t => { t.expected = { path: "src/ui/play.js", format: "module-data", anchor: "function:validatePlace" }; },
    t => { t.answer = 30; }
  ]) { const t = task(1); modifier(t); await assert.rejects(lecteur.profil(t)); }
});

test("cercle catalogue : archive d'annotation conservée et raccordement d'identité strictement borné", async () => {
  const avant = execFileSync("git", ["show", "6f121846a91f8629616a7e64f7860d19fcc7442a:" + path], { cwd, encoding: "utf8" });
  const apres = await readFile(new URL(path, root), "utf8");
  const annote = execFileSync("git", ["show", "908b6f7970d606508a5a347319d95acc89c754d7:" + path], { cwd, encoding: "utf8" });
  assert.equal(sourceHistoriqueConservee(path, avant, annote), true);
  assert.equal(sourceCercleCatalogueConservee(avant, apres), true);
  assert.equal(sourceCercleCatalogueConservee(avant, appliquerCsp(apres.replace("ecartDeg <= 5 ? 10", "ecartDeg <= 10 ? 10"))), false);
  assert.equal(sourceCercleCatalogueConservee(avant, appliquerCsp(apres.replace("sin θ = −1", "sin θ = 1"))), false);
  assert.equal(sourceCercleCatalogueConservee(avant, appliquerCsp(apres.replace('legacyEventId ??', 'autreIdentite ??'))), false);
});

test("cercle catalogue : dix-huit candidats, sources exactes et ordre des dix identités du moteur", async () => {
  const inventaire = JSON.parse(await readFile(new URL("docs/experiences/inventaire-pilote-cercle-catalogue-s6.json", root), "utf8"));
  const schemas = await chargerSchemasExperiences(), objets = [];
  assert.equal(inventaire.definitions.length, 18);
  for (const r of inventaire.definitions) {
    const o = JSON.parse(await readFile(new URL("experiences/objets/pilote/" + r.id + ".json", root), "utf8"));
    objets.push(o);
    assert.equal(o.status, "review"); assert.equal(o.review, undefined);
    assert.equal(schemas.get(o.type)(o), true, JSON.stringify(schemas.get(o.type).errors));
    const issues = [];
    await preparerSources({ objet: o }, lecteur, (_e, rule) => issues.push(rule));
    assert.deepEqual(issues, [], o.id);
  }
  assert.equal(objets.filter(o => o.type === "exercise").length, 10);
  const doc = parseHTML(await readFile(new URL(path, root), "utf8"));
  const pile = [doc]; let script;
  while (pile.length) {
    const n = pile.pop();
    if (n.tagName === "script" && n.attrs.some(a => a.name === "data-experience-id" && a.value === "catalogue-cercle-interface")) script = n.childNodes.map(c => c.value || "").join("");
    pile.push(...(n.childNodes || []));
  }
  const body = parseJS(script, { ecmaVersion: 2022 }).body[0].expression.callee.body.body;
  const defis = body.flatMap(n => n.type === "VariableDeclaration" ? n.declarations : []).find(d => d.id.name === "DEFIS").init.elements;
  const valeur = (n, cle) => n.properties.find(p => p.key.name === cle).value.value;
  assert.deepEqual(defis.map(n => valeur(n, "experienceId")), inventaire.units.map(u => u.sourceAnchor));
  assert.deepEqual(defis.map(n => valeur(n, "legacyEventId")), inventaire.units.map(u => u.legacyEventId));
  assert.deepEqual(inventaire.units.map(u => u.legacyEventId), Array.from({ length: 10 }, (_, i) => "defi-" + (i + 1)));
  const mission = objets.find(o => o.type === "mission");
  assert.deepEqual(mission.components, inventaire.units.map(u => u.experience));
  const exercice = objets.find(o => o.type === "exercise");
  assert.equal(exercice.accessibility.modalities.includes("keyboard"), false);
  assert.ok(inventaire.excluded.some(e => e.kind === "aggregate"));
  assert.ok(inventaire.excluded.some(e => e.kind === "inactive-tab"));
});

test("cercle catalogue : préparation initiale conservée en archive, sans repli actif vers v1", async () => {
  await assert.rejects(lecteur.fermeture({ id: context.id, version: 1 }), /archiv/);
  const ancienne = await lecteur.fermeture({ id: context.id, version: 1 }, { archiveOnly: true });
  assert.equal(ancienne.sourceRevision, "908b6f7970d606508a5a347319d95acc89c754d7");
  assert.match(ancienne.lire(path), /"version": "1\.1\.0"/);
  const courante = await lecteur.fermeture(context);
  assert.equal(courante.sourceRevision, "09b408333a12fe3ce812789770c15d305ed96a73");
  assert.match(courante.lire(path), /legacyEventId \?\?/);
  assert.notEqual(ancienne.signature, courante.signature);
});
