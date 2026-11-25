import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { sourceHistoriqueConservee } from "../../scripts/lib/experiences-conservation.mjs";

const root = new URL("../../", import.meta.url), cwd = fileURLToPath(root);
const lire = async p => readFile(new URL(p, root), "utf8");
const preuve = JSON.parse(await lire("docs/experiences/assemblage-cercle-s6.proposition.json"));
const registre = JSON.parse(await lire("experiences/fermetures-sources.json"));
const sha = s => createHash("sha256").update(s.replace(/\r\n/g, "\n")).digest("hex");

test("assemblage cercle : périmètre exact des modules, DOM, styles, outil et dépendances de construction", async () => {
  const fermeture = registre.closures.find(c => c.id === preuve.sourceClosure.id && c.version === preuve.sourceClosure.version);
  assert.equal(preuve.status, "proposed");
  assert.equal(preuve.applicationVersion, "1.4.1");
  assert.equal(preuve.sourceRevision, fermeture.sourceRevision);
  const langues = (await readdir(new URL("web/i18n/", root))).filter(p => p.endsWith(".json")).map(p => "web/i18n/" + p);
  const attendus = [...fermeture.sources.map(s => s.path), "src/index.template.html", "src/styles/app.css", "scripts/build-standalone.py", "web/boite-idees.css", "web/boite-idees.js", ...langues].sort();
  assert.deepEqual(preuve.inputs.map(s => s.path), attendus);
  assert.equal(new Set(attendus).size, attendus.length);
  assert.deepEqual(preuve.outputs.map(s => s.path), ["index.html", "versions/v1.4/standalone.html"]);
});

test("assemblage cercle : archive exacte et entrées effectives du livrable conservées", async () => {
  for (const f of [...preuve.inputs, ...preuve.outputs]) {
    const archive = execFileSync("git", ["-c", "core.longpaths=true", "show", preuve.sourceRevision + ":" + f.path], { cwd, encoding: "utf8", maxBuffer: 8 * 1024 * 1024 });
    assert.equal(sha(archive), f.sha256LF, "Archive : " + f.path);
    if (f.path.startsWith("web/i18n/")) {
      // Le constructeur lui-même reste contrôlé octet pour octet. Cette sélection
      // suit son ordre d'itération ; une clé absente ou réordonnée change l'empreinte.
      assert.deepEqual(f.consumedKeys, ["ideeAction", "ideeAvertissement"]);
      const selection = texte => JSON.stringify(Object.fromEntries(Object.entries(JSON.parse(texte)).filter(([k]) => f.consumedKeys.includes(k))));
      assert.equal(sha(selection(archive)), f.sha256Selection, "Sélection archivée : " + f.path);
      assert.equal(sha(selection(await lire(f.path))), f.sha256Selection, "Sélection courante : " + f.path);
    } else {
      assert.equal(f.consumedKeys, undefined);
      assert.equal(f.sha256Selection, undefined);
      assert.equal(sha(await lire(f.path)), f.sha256LF, "Courant : " + f.path);
    }
  }
  assert.equal(preuve.outputs[0].sha256LF, preuve.outputs[1].sha256LF);
  assert.equal(preuve.reproduction.command, "python3 scripts/build-standalone.py --check");
  assert.deepEqual(preuve.browserQualification.viewports, [1280, 360]);
  assert.ok(preuve.browserQualification.limitations.length > 0);
});

test("assemblage cercle : conservation du DOM, des styles et des règles depuis le relevé legacy", async () => {
  assert.equal(preuve.legacyRevision, "6f121846a91f8629616a7e64f7860d19fcc7442a");
  for (const f of preuve.inputs) {
    const ancien = execFileSync("git", ["-c", "core.longpaths=true", "show", preuve.legacyRevision + ":" + f.path], { cwd, encoding: "utf8", maxBuffer: 8 * 1024 * 1024 });
    const courant = await lire(f.path);
    if (f.path === "src/pedagogy/lessons.js") assert.equal(sourceHistoriqueConservee(f.path, ancien, courant), true);
    else if (f.path === "src/ui/main.js")
      assert.equal(courant.replace(/\r\n/g, "\n").replace("const VERSION = '1.4.1';", "const VERSION = '1.4.0';"), ancien.replace(/\r\n/g, "\n"));
    else if (f.path.startsWith("web/i18n/")) {
      // Le constructeur ne consomme que ces deux clés, les autres traductions restent hors livrable.
      const a = JSON.parse(ancien), b = JSON.parse(courant);
      for (const cle of ["ideeAction", "ideeAvertissement"]) assert.equal(b[cle], a[cle], f.path + "#" + cle);
    } else assert.equal(sha(courant), sha(ancien), f.path);
  }
});
