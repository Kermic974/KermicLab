import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { chargerSchemasReferentiel } from "../../scripts/lib/referentiel-structure.mjs";
import { indexerDonneesJSON } from "../../scripts/lib/experiences-adaptateurs.mjs";

const cwd = fileURLToPath(new URL("../../", import.meta.url));
const revision = "6f121846a91f8629616a7e64f7860d19fcc7442a";
const lire = p => readFile(new URL("../../" + p, import.meta.url), "utf8").then(JSON.parse);
const historique = path => execFileSync("git", ["show", `${revision}:${path}`], { cwd, encoding: "utf8" });
const hashLF = code => createHash("sha256").update(code.replace(/\r\n/g, "\n")).digest("hex");

test("proposition S6 : les 28 sources du cercle sont figées dans Git et le graphe déclaré est fermé", async () => {
  const a = await lire("docs/experiences/fermeture-cercle-s6.proposition.json");
  assert.equal(a.status, "proposed");
  assert.equal(a.sourceRevision, revision);
  assert.equal(a.formatVersion, 1);
  assert.deepEqual(a.roots, ["src/ui/main.js"]);
  assert.equal(a.modules.length, 28);
  const chemins = new Set(a.modules.map(m => m.path));
  assert.equal(chemins.size, a.modules.length);
  assert.ok(a.roots.every(p => chemins.has(p)));
  for (const m of a.modules) {
    assert.match(m.path, /^src\/[a-z][a-z/-]*\.js$/);
    assert.equal(hashLF(historique(m.path)), m.sha256LF, m.path);
    assert.match(m.astSha256, /^[a-f0-9]{64}$/);
    assert.equal(new Set(m.imports).size, m.imports.length);
    assert.ok(m.imports.every(p => chemins.has(p)), m.path);
  }
  // Cette preuve vérifie les sources/liaisons déclarées ; elle ne reparse pas l'AST ni ne qualifie le runtime.
});

test("proposition S6 : les formes et clés d'échecs décrivent les sources historiques réelles", async () => {
  const a = await lire("docs/experiences/formats-echecs-s6.audit.json");
  assert.equal(a.status, "audit");
  assert.equal(a.sourceRevision, revision);
  const code = historique("catalogue/echecs/page.html");
  assert.equal(hashLF(code), a.sha256LF);
  // Extraction de cette fixture historique exacte, après vérification de son hash ; pas un lecteur HTML générique.
  const scripts = [...code.matchAll(/<script type="application\/json" id="parcours-echecs">([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length, 1);
  const donnees = JSON.parse(scripts[0][1]);
  const pile = [donnees], types = new Map(), cles = new Set();
  let total = 0;
  while (pile.length) {
    const n = pile.pop();
    if (!n || typeof n !== "object") continue;
    if (Array.isArray(n.exercices)) for (const [k, ex] of n.exercices.entries()) {
      total++;
      types.set(ex.type, (types.get(ex.type) || 0) + 1);
      const cle = `${n.id}/${k}`;
      assert.equal(cles.has(cle), false, cle);
      cles.add(cle);
      const forme = a.forms.find(f => f.type === ex.type && JSON.stringify(f.fields) === JSON.stringify(Object.keys(ex).sort()));
      assert.ok(forme, "forme auditée");
      if (ex.etapes) assert.ok(ex.etapes.every(e => Object.keys(e).every(c => forme.stepFields.includes(c))));
    }
    pile.push(...Object.values(n));
  }
  assert.deepEqual(Object.fromEntries(types), { coup: 21, qcm: 16 });
  assert.equal(total, a.forms.reduce((s, f) => s + f.count, 0));
  assert.equal(total, a.legacyStorageKeys.count);
  assert.equal(cles.size, a.legacyStorageKeys.unique);
  assert.ok(a.legacyStorageKeys.examples.every(c => cles.has(c)));
});

test("proposition S6 : les quatre candidats S4 couvrent les cinq dettes JSON et leurs ancres exactes", async () => {
  const a = await lire("docs/experiences/cibles-pilote-s7.proposition.json");
  const inventaire = await lire("docs/experiences/inventaire-pilote-json-s6.json");
  const schemas = await chargerSchemasReferentiel();
  assert.equal(a.status, "proposed");
  assert.equal(a.sourceRevision, revision);
  assert.equal(a.candidates.length, 4);
  const ids = new Set(a.candidates.map(c => c.id));
  assert.equal(ids.size, 4);
  for (const c of a.candidates) {
    assert.equal(schemas.get("microskill")(c), true, c.id);
    assert.equal(c.status, "draft");
    assert.equal(c.version, 1);
  }
  const dettes = inventaire.units.filter(u => u.s7TargetGap);
  assert.equal(a.assignments.length, 5);
  assert.deepEqual(a.assignments.map(a => a.experience.id).sort(), dettes.map(d => d.experience.id).sort());
  for (const affectation of a.assignments) {
    assert.equal(ids.has(affectation.candidateTarget), true);
    const dette = dettes.find(d => d.experience.id === affectation.experience.id);
    assert.deepEqual(affectation.experience, dette.experience);
    assert.deepEqual(affectation.source, dette.sources[0]);
    const source = await lire(affectation.source.path);
    assert.ok(indexerDonneesJSON(source).has(affectation.source.anchor));
    assert.ok(affectation.limit.length > 0);
  }
});
