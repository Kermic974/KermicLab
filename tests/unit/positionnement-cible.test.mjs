// Demande de test de positionnement et repérage de la cible, sans modèle (worker/src/positionnement-cible.js, ADR 0047).
import { test } from "node:test";
import assert from "node:assert/strict";
import { cibleDuMessage, intentionPositionnement } from "../../worker/src/positionnement-cible.js";
import worker from "../../worker/src/index.js";

const ciblage = { metiers: { infirmier: "Infirmier", "agent-arboricole": "Agent, agente arboricole" }, disciplines: { geometrie: "Géométrie" } };

test("demandes reconnues, en français et en anglais ; questions voisines non reconnues", () => {
  for (const m of ["Test de positionnement", "Je veux me positionner en maths", "où j'en suis en physique ?", "Lance un test de niveau", "Test my level in maths", "Placement test in physics"]) {
    assert.equal(intentionPositionnement(m), true, m);
  }
  for (const m of ["Où j'en suis ?", "c'est quoi le positionnement d'un satellite ?", "bonjour", ""]) assert.equal(intentionPositionnement(m), false, m);
});

test("cible : matières, classes, disciplines et métiers repérés par mots entiers, formes féminines comprises", () => {
  assert.deepEqual(cibleDuMessage("me positionner en maths 4e", ciblage), { matieres: ["mathematiques"], classes: ["4e"], disciplines: [], metiers: [] });
  assert.deepEqual(cibleDuMessage("test pour devenir infirmier", ciblage).metiers, ["infirmier"]);
  assert.deepEqual(cibleDuMessage("test agent arboricole", ciblage).metiers, ["agent-arboricole"]);
  assert.deepEqual(cibleDuMessage("test de géométrie en seconde", ciblage), { matieres: [], classes: ["seconde"], disciplines: ["geometrie"], metiers: [] });
  assert.deepEqual(cibleDuMessage("mathématiciens", ciblage).matieres, [], "mot entier seulement");
});

test("chat : carte de positionnement préremplie, sans modèle, avec la page visée et les règles des données en sources", async () => {
  const r = await worker.fetch(new Request("https://api.kermiclab.test/api/chat", {
    method: "POST", headers: { "content-type": "application/json", "cf-connecting-ip": "7.7.7.7" },
    body: JSON.stringify({ message: "me positionner sur le théorème de Pythagore en 4e", langue: "fr" })
  }), { LLM_ACTIF: "false" }, { waitUntil() {} });
  const d = await r.json();
  assert.equal(d.intention, "positionnement");
  assert.deepEqual(d.cartes[0].cible.classes, ["4e"]);
  assert.deepEqual(d.cartes[0].cible.notions, ["pythagore"]);
  assert.deepEqual(d.sources.map((s) => s.id), ["pythagore", "confidentialite"]);
  assert.match(d.texte, /restent sur ton appareil/);
});
