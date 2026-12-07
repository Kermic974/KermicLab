import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { creerLecteurSources } from "../../scripts/lib/experiences-sources.mjs";

const cwd = fileURLToPath(new URL("../../", import.meta.url));
const contexte = { id: "circle-runtime", version: 1 };

test("sources préparées : contrôles UI résolus uniquement dans la fermeture exacte", async () => {
  const lecteur = creerLecteurSources(cwd);
  const ref = { path: "src/ui/input.js", format: "module-data", anchor: "export:bind" };
  await assert.rejects(lecteur.source(ref), /Chemin source interdit/);
  const controle = await lecteur.source(ref, contexte);
  assert.equal(controle.preparedExpression.kind, "FunctionDeclaration");
  assert.match(controle.preparedExpression.sha256, /^[a-f0-9]{64}$/);
  assert.equal(typeof controle, "object");
  await assert.rejects(lecteur.source(ref, { ...contexte, version: 2 }));
  await assert.rejects(lecteur.source({ ...ref, path: "src/ui/inconnu.js" }, contexte), /hors de la fermeture/);
  await assert.rejects(lecteur.source({ ...ref, anchor: "export:callbackInvente" }, contexte), /Ancre source/);
});

test("sources préparées : les huit unités et leurs prédicats restent des données d'archive", async () => {
  const lecteur = creerLecteurSources(cwd);
  const ids = ["unite", "cosinus", "sinus", "identite-pythagore", "quadrants", "symetries", "tangente", "radians"];
  for (const id of ids) {
    const ref = { path: "src/pedagogy/lessons.js", format: "module-data", anchor: "cercle-lecon-" + id };
    const unite = await lecteur.source(ref, contexte);
    assert.equal(unite.experienceId, ref.anchor);
    assert.equal(typeof unite.start, "number");
    assert.equal(typeof unite.task, "string");
    assert.deepEqual(await lecteur.source({ ...ref, anchor: ref.anchor + ":check" }, contexte), unite.check);
    assert.equal(unite.check.preparedExpression.kind, "FunctionExpression");
    assert.equal(typeof unite.check, "object");
  }
  const f = await lecteur.fermeture(contexte);
  f.paths.length = 0;
  f.adoption.status = "adopted";
  const intacte = await lecteur.fermeture(contexte);
  assert.equal(intacte.paths.length, 28);
  assert.equal(intacte.adoption.status, "proposed");
});
