// Conversations avec les agents (sprint « Lia et l'équipe », lot 6) : web/conversations.js.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as conv from "../../web/conversations.js";

const D = "2026-11-30T10:00:00.000Z";
const date = (i) => new Date(Date.parse(D) + i * 1000).toISOString();

test("état initial et relecture d'un stockage invalide", () => {
  assert.deepEqual(conv.normaliser(null), conv.etatInitial());
  assert.deepEqual(conv.normaliser({ fils: "x", consentement: { version: "cgu-donnees-v2", date: "hier", synchro: true } }), conv.etatInitial());
  const e = conv.normaliser({ fils: [{ id: "lia", messages: [{ auteur: "moi", texte: "  ", date: D }, { auteur: "<x>", texte: "a", date: D }, { auteur: "moi", texte: "ok", date: "2026" }] }] });
  assert.deepEqual(e.fils, [], "messages invalides écartés, fil vide supprimé");
});

test("ajouter : fil créé, remonté en tête, borné ; audit normalisé sans texte de la question", () => {
  let e = conv.ajouter(conv.etatInitial(), "lia", [
    { auteur: "moi", texte: "c'est quoi le sinus ?", date: date(0) },
    { auteur: "lia", texte: "Voici la page.", date: date(1), audit: conv.auditDeReponse({ type: "maquette", maquette: { id: "trigo-cercle", titre: "Cercle" }, sources: [{ type: "maquette", id: "trigo-cercle", titre: "Cercle" }, { type: "x", url: "javascript:alert(1)" }] }) }
  ]);
  e = conv.ajouter(e, "prof-cm2", { auteur: "moi", texte: "bonjour", date: date(2) });
  assert.deepEqual(e.fils.map((f) => f.id), ["prof-cm2", "lia"]);
  const audit = e.fils[1].messages[1].audit;
  assert.equal(audit.agent, "lia");
  assert.equal(audit.type, "maquette");
  assert.deepEqual(audit.sources.map((s) => s.id), ["trigo-cercle", "trigo-cercle"], "source javascript: écartée");
  assert.equal("audit" in e.fils[1].messages[0], false, "pas d'audit sur un message de l'utilisateur");
  e = conv.ajouter(e, "lia", Array.from({ length: conv.MAX_MESSAGES + 5 }, (_, i) => ({ auteur: "moi", texte: `m${i}`, date: date(10 + i) })));
  assert.equal(e.fils[0].messages.length, conv.MAX_MESSAGES);
  assert.equal(e.fils[0].messages.at(-1).texte, `m${conv.MAX_MESSAGES + 4}`);
  assert.equal(conv.ajouter(e, "<b>", { auteur: "moi", texte: "x", date: D }).fils.length, 2, "identifiant de fil invalide refusé");
  let beaucoup = conv.etatInitial();
  for (let i = 0; i < conv.MAX_FILS + 3; i += 1) beaucoup = conv.ajouter(beaucoup, `prof-${i}`, { auteur: "moi", texte: "x", date: date(i) });
  assert.equal(beaucoup.fils.length, conv.MAX_FILS);
  assert.equal(beaucoup.fils.at(-1).id, "prof-3", "les plus anciens sont oubliés");
  assert.equal(conv.ajouter(conv.etatInitial(), "lia", { auteur: "moi", texte: "x".repeat(5000), date: D }).fils[0].messages[0].texte.length, conv.MAX_TEXTE);
});

test("auditDeReponse : IA, Modérateur, destinataires et consultations, quota", () => {
  const ia = conv.auditDeReponse({
    type: "conversation", intention: "tuteur", sources: [{ type: "maquette", id: "fractions" }],
    destinataires: { agents: ["prof-cm2"], groupes: ["avenir"], consultes: ["prof-cm2"] },
    llm: { fournisseur: "cloudflare-ai-gateway", modele: "custom/haiku", harness: { prompt: "tuteur-catalogue-v2", version: "2.0.0" }, pseudonymisation: { remplacements: 1 }, quota: { restants: 4 } }
  });
  assert.deepEqual(ia.destinataires, ["prof-cm2", "avenir"]);
  assert.deepEqual(ia.consultes, ["prof-cm2"]);
  assert.deepEqual(ia.llm, { fournisseur: "cloudflare-ai-gateway", modele: "custom/haiku", harness: "tuteur-catalogue-v2 2.0.0", remplacements: 1 });
  assert.equal(ia.quotaRestant, 4);
  assert.equal(ia.routage, "tuteur");
  const mod = conv.auditDeReponse({ type: "moderation", agent: "moderateur", intervention: "detresse" });
  assert.equal(mod.agent, "moderateur");
  assert.equal(mod.moderation, "detresse");
  const prof = conv.auditDeReponse({ reponse: "Essaie…", agent: "prof-cm2", quota: { restantes: 9 }, llm: { modele: "custom/haiku" } });
  assert.equal(prof.type, "equipe");
  assert.equal(prof.quotaRestant, 9);
  assert.equal("llm" in conv.auditDeReponse({ type: "reponse" }), false, "sans IA : pas de modèle");
});

test("résumé, effacement, export", () => {
  let e = conv.ajouter(conv.etatInitial(), "lia", { auteur: "moi", texte: "a".repeat(200), date: date(0) });
  e = conv.ajouter(e, "metiers", { auteur: "metiers", texte: "Voici le métier.", date: date(1) });
  const r = conv.resume(e);
  assert.deepEqual(r.map((f) => [f.id, f.nombre, f.auteur]), [["metiers", 1, "metiers"], ["lia", 1, "moi"]]);
  assert.equal(r[1].apercu.length, 140);
  assert.deepEqual(conv.effacerFil(e, "lia").fils.map((f) => f.id), ["metiers"]);
  const consenti = conv.consentir(e, { synchro: true, jour: "2026-11-30" });
  assert.equal(conv.effacerTout(consenti).fils.length, 0);
  assert.equal(conv.effacerTout(consenti).consentement.synchro, true, "le consentement se retire séparément");
  const x = conv.exporter(consenti, new Date(D));
  assert.equal(x.format, "kermiclab-conversations");
  assert.equal(x.exporte, D);
  assert.equal(x.fils.length, 2);
  assert.equal(x.consentement.version, "cgu-donnees-v2");
});

test("reprise de l'historique de l'équipe : un fil par professeur, sans doublon", () => {
  const historiques = {
    "prof-cm2": [{ de: "eleve", texte: "bonjour" }, { de: "professeur", texte: "Bonjour ! Que veux-tu travailler ?" }, { de: "pirate", texte: "x" }],
    "inconnu": [{ de: "eleve", texte: "x" }]
  };
  const e = conv.reprendreEquipe(conv.etatInitial(), historiques, new Date(D));
  assert.deepEqual(e.fils.map((f) => f.id), ["prof-cm2"]);
  assert.deepEqual(e.fils[0].messages.map((m) => m.auteur), ["moi", "prof-cm2"]);
  assert.equal(e.fils[0].messages[1].audit.routage, "reprise");
  assert.equal(conv.reprendreEquipe(e, historiques).fils[0].messages.length, 2, "déjà repris : rien n'est dupliqué");
});

test("consentement cgu-donnees-v2 : synchronisation seulement après acceptation, retrait possible", () => {
  const e = conv.etatInitial();
  assert.equal(conv.doitSynchroniser(e), false);
  assert.equal(conv.doitSynchroniser(conv.consentir(e, { synchro: true, jour: "2026-11-30" })), true);
  assert.equal(conv.doitSynchroniser(conv.consentir(e, { synchro: true, jour: "demain" })), false);
  assert.equal(conv.doitSynchroniser(conv.retirerSynchro(conv.consentir(e, { synchro: true, jour: "2026-11-30" }))), false);
  assert.equal(conv.normaliser({ consentement: { version: "cgu-donnees-v1", date: "2026-11-30", synchro: true } }).consentement.synchro, false, "v1 ne couvre pas les conversations");
});
