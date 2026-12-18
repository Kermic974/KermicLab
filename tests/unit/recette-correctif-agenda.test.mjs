import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { APRES, AVANT, FICHIERS, corrigerAgenda } from "../../worker/recette/correctifs/agenda-echappement-date.mjs";

// Correctif de recette : date du champ « Aller à une date » de Mon Agenda échappée (worker/recette/README.md).
const DOSSIER = new URL("../../worker/recette/ressources/maquette-parcours/", import.meta.url);

test("le correctif échappe la date une seule fois, reste idempotent et refuse un code d'agenda inattendu", () => {
  const source = `const toolbar='<label class="module-control">Aller à une date ${AVANT}</label>';`;
  const corrige = corrigerAgenda(source);
  assert.ok(corrige.includes(APRES));
  assert.ok(!corrige.includes(AVANT));
  assert.equal(corrigerAgenda(corrige), corrige, "idempotent");
  assert.throws(() => corrigerAgenda("const toolbar='';"), /trouvé 0 fois/);
  assert.throws(() => corrigerAgenda(source + source), /trouvé 2 fois/);
});

test("les six pages de la maquette portent le correctif, et aucune date n'est plus insérée sans échappement", () => {
  for (const fichier of FICHIERS) {
    const js = readFileSync(fichier, "utf8");
    assert.equal(js.split(APRES).length - 1, 1, fichier.pathname);
    assert.ok(!js.includes(AVANT), fichier.pathname);
  }
  for (const nom of readdirSync(DOSSIER).filter((n) => n.endsWith(".js"))) {
    assert.ok(!readFileSync(new URL(nom, DOSSIER), "utf8").includes(`value="'+anchor+'"`), nom);
  }
});

test("une date valide est rendue à l'identique, une valeur piégée est neutralisée", () => {
  const ligne = readFileSync(FICHIERS[0], "utf8").match(/^const esc=(v=>.+);$/m);
  assert.ok(ligne, "fonction d'échappement de la maquette introuvable");
  const esc = new Function(`return ${ligne[1]};`)();
  assert.equal(esc("2026-12-07"), "2026-12-07");
  assert.equal(esc(`"><img src=x onerror=alert(1)>`), "&quot;&gt;&lt;img src=x onerror=alert(1)&gt;");
});
