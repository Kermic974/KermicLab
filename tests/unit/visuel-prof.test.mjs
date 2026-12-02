import { test } from "node:test";
import assert from "node:assert/strict";
import { nomFichierVisuel, validerVisuel } from "../../web/visuel-prof.js";

test("visuel professeur : schémas, relations et graphiques bornés", () => {
  const etapes = validerVisuel({
    type: "etapes", titre: " La démarche scientifique ",
    contenu: " Observer \n Formuler \n Tester \n Conclure "
  });
  assert.deepEqual(etapes, { ok: true, visuel: {
    type: "etapes", titre: "La démarche scientifique",
    elements: ["Observer", "Formuler", "Tester", "Conclure"]
  } });
  assert.equal(validerVisuel({ type: "relations", titre: "", contenu: "x" }).code, "titre-requis");
  assert.equal(validerVisuel({ type: "etapes", titre: "Flux", contenu: "" }).code, "contenu-requis");
  assert.equal(validerVisuel({ type: "inconnu", titre: "x", contenu: "x" }).code, "type-invalide");
  const barres = validerVisuel({ type: "barres", titre: "Résultats", contenu: "A : 12\nB: 8,5" });
  assert.deepEqual(barres.visuel.elements, [{ etiquette: "A", valeur: 12 }, { etiquette: "B", valeur: 8.5 }]);
  assert.equal(validerVisuel({ type: "barres", titre: "x", contenu: "A: beaucoup" }).code, "format-valeurs");
  assert.equal(validerVisuel({ type: "progression", titre: "x", contenu: "Cours: 101" }).code, "progression-valeur");
});

test("visuel professeur : nom de fichier sûr et portable", () => {
  assert.equal(nomFichierVisuel("Énergie & transferts", "svg"), "energie-transferts.svg");
  assert.equal(nomFichierVisuel("///", "png"), "visuel-kermiclab.png");
});
