import { test } from "node:test";
import assert from "node:assert/strict";
import { sessionPourNouvelle, vueCompteNouvelle } from "../../web/experience-nouvelle.js";

const valide = {
  active: true, api: "https://api.example.test", lie: true, identifiant: "pilote",
  maintenant: 100, serveur: { jeton: "local", expire: 101 }, synchro: { jetonServeur: "synchro", expire: 102 }
};

test("Nouvelle est opt-in, liée à une session serveur non provisoire et hors démo", () => {
  for (const options of [{ active: undefined }, { active: "1" }, { api: "" }, { environnementTest: true },
    { demo: true }, { lie: false }, { provisoire: true }, { identifiant: "" }, { maintenant: 102 }]) {
    assert.equal(sessionPourNouvelle({ ...valide, ...options }), null);
  }
  assert.deepEqual(sessionPourNouvelle(valide), { identifiant: "pilote", jeton: "local", expire: 101 });
  assert.equal(sessionPourNouvelle({ ...valide, maintenant: 101 }).jeton, "synchro");
});

test("la recette privée préserve la même session en origine locale seulement sur opt-in explicite", () => {
  const contexte = { ...valide, api: "", environnementTest: true };
  assert.equal(sessionPourNouvelle(contexte), null);
  const pilote = { ...contexte, recettePilote: true };
  assert.equal(sessionPourNouvelle(pilote)?.jeton, "local");
  for (const options of [{ api: "https://api.example.test" }, { environnementTest: false },
    { active: false }, { demo: true }, { lie: false }, { provisoire: true }, { maintenant: 102 }]) {
    assert.equal(sessionPourNouvelle({ ...pilote, ...options }), null);
  }
});

test("l’offre et les rôles ne sont affichés qu’après validation du même compte et jeton par le Worker", () => {
  const origine = sessionPourNouvelle(valide);
  const reponse = { statut: 200, donnees: { actuelle: { libelle: "Gratuite" }, roles: [{ libelle: "Visiteur" }], offres: [] } };
  assert.deepEqual(vueCompteNouvelle(reponse, origine, origine), {
    identifiant: "pilote", offre: "Gratuite", roles: "Visiteur"
  });
  assert.equal(vueCompteNouvelle(reponse, origine, null), null);
  assert.equal(vueCompteNouvelle(reponse, origine, { ...origine, jeton: "neuf" }), null);
  assert.equal(vueCompteNouvelle(reponse, origine, { ...origine, identifiant: "autre" }), null);
  assert.equal(vueCompteNouvelle({ ...reponse, statut: 401 }, origine, origine), null);
  assert.equal(vueCompteNouvelle({ statut: 200, donnees: { actuelle: null, roles: [] } }, origine, origine), null);
});
