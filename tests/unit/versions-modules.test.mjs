import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { versionnerModules } from "../../scripts/lib/versions-modules.mjs";

test("une modification transitive versionne tout le graphe du navigateur, sans doubler une dépendance partagée", async () => {
  const dossier = await mkdtemp(join(tmpdir(), "modules-versionnes-"));
  const app = 'import "./a.js";\nimport { valeur } from "./b.js";\nconst lazy = () => import("./sous/option.js");\n';
  const a = 'export { valeur } from "./b.js";\n';
  const b = 'import "./a.js";\nexport { valeur } from "./final.js";\n';
  const option = 'import { valeur } from "../b.js";\n';
  const fichier = (f) => join(dossier, f);
  try {
    await mkdir(fichier("sous"));
    const construire = async (contenuFinal) => {
      await Promise.all(Object.entries({ "app.js": app, "a.js": a, "b.js": b, "final.js": contenuFinal, "sous/option.js": option })
        .map(([nom, contenu]) => writeFile(fichier(nom), contenu)));
      return versionnerModules(dossier, ["app.js"]);
    };
    const initial = "export const valeur = 1;";
    const x = await construire(initial);
    assert.equal(await construire(initial), x, "un build identique conserve ses URL");
    const y = await construire(initial.replace("1", "2"));
    assert.notEqual(y, x, "modifier une dépendance transitive change l’URL d’entrée");
    assert.equal(await readFile(fichier("app.js"), "utf8"),
      app.replace("./a.js", `./a.js?v=${y}`).replace("./b.js", `./b.js?v=${y}`).replace("./sous/option.js", `./sous/option.js?v=${y}`));
    assert.equal(await readFile(fichier("a.js"), "utf8"), a.replace("./b.js", `./b.js?v=${y}`));
    assert.equal(await readFile(fichier("b.js"), "utf8"), b.replace("./a.js", `./a.js?v=${y}`).replace("./final.js", `./final.js?v=${y}`));
    assert.equal(await readFile(fichier("sous/option.js"), "utf8"), option.replace("../b.js", `../b.js?v=${y}`));
  } finally { await rm(dossier, { recursive: true, force: true }); }
});
