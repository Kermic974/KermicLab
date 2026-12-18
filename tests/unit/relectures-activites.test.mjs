import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import worker, { _reinitialiser } from "../../worker/src/index.js";
import { CATALOGUE } from "../../worker/src/generated/catalogue.js";
import { VERSION_CONSENTEMENT } from "../../web/comptes.js";
import { VERSION_ACCORD_ELEVE } from "../../web/professeur.js";
import { sha256Hex } from "../../web/compte-local.js";
import { creerD1Complet } from "../helpers/d1-complet.mjs";

// Relecture des activités (refonte S00, lot 1 ; migration 0019) : le parent ou le professeur accuse la relecture
// d'une activité terminée par un élève de son périmètre. Fermée par défaut, et aucun texte n'est enregistré.
const ORIGINE = "https://www.kermiclab.online";
const MDP = "Correct-Cheval-9";
const MATHS = CATALOGUE.index.maquettes.find((m) => m.sujet.startsWith("mathematiques/"))?.id;
const NOTIONS = CATALOGUE.index.maquettes.filter((m) => !m.sujet.startsWith("jeux/") && CATALOGUE.pages[m.id]).map((m) => m.id).slice(0, 2);

let env;
beforeEach(() => {
  env = { DB: creerD1Complet(), COMPTES_LOCAUX_SECRET: "s".repeat(40), ORIGINES_AUTORISEES: ORIGINE, RELECTURES_ACTIVITES_ACTIVES: "true" };
  _reinitialiser();
});
afterEach(() => env.DB.sqlite.close());

const sql = () => env.DB.sqlite;
const ctx = { waitUntil: () => {} };
async function appeler(chemin, { methode = "POST", corps, jeton } = {}) {
  const r = await worker.fetch(new Request(`https://api.test${chemin}`, {
    method: methode,
    headers: { origin: ORIGINE, "cf-connecting-ip": "1.2.3.4", "content-type": "application/json", ...(jeton ? { authorization: `Bearer ${jeton}` } : {}) },
    body: corps === undefined ? undefined : JSON.stringify(corps)
  }), env, ctx);
  let donnees = null;
  try { donnees = await r.json(); } catch { /* 204 */ }
  return { statut: r.status, donnees };
}
const famille = (route, options) => appeler(`/api/famille/${route}`, options);
const prof = (route, options) => appeler(`/api/professeur/${route}`, options);
async function inscrire(identifiant, motDePasse = MDP) {
  const r = await appeler("/api/compte-local/inscription", { corps: { identifiant, motDePasse } });
  assert.equal(r.statut, 201, JSON.stringify(r.donnees));
  return r.donnees.jeton;
}
const compteId = async (jeton) => sql().prepare("SELECT compte_id FROM sessions_locales WHERE jeton_hash = ?").get(await sha256Hex(jeton)).compte_id;
const donnerRole = async (jeton, role) => sql().prepare("INSERT INTO attributions_roles (type_compte, compte_id, role_id) VALUES ('compte-local', ?, ?)").run(await compteId(jeton), role);
const relectures = () => sql().prepare("SELECT origine, activite_id, eleve_id, auteur_id FROM relectures_activites").all();

/** Un parent, son enfant, et un défi donné à cet enfant. */
async function familleAvecDefi() {
  const parent = await inscrire("papa.kermic");
  await donnerRole(parent, "parent");
  const enfant = await inscrire("noe.kermic", "Petit-Renard-42");
  const { donnees: invitation } = await famille("invitation", { jeton: enfant });
  const lien = await famille("rejoindre", { jeton: parent, corps: { code: invitation.code, prenom: "Noé", trancheAge: "11-14", consentement: VERSION_CONSENTEMENT } });
  assert.equal(lien.statut, 201, JSON.stringify(lien.donnees));
  const defi = await famille("activites", { jeton: parent, corps: { type: "defi", cible: { enfantId: lien.donnees.id }, notions: NOTIONS } });
  assert.equal(defi.statut, 201, JSON.stringify(defi.donnees));
  return { parent, enfant, enfantId: lien.donnees.id, activite: defi.donnees.id };
}
const terminer = (jeton, activite, route = famille) => route("resultats", { methode: "PUT", jeton, corps: { resultats: [{ activite, reussis: 4, total: 5, dureeS: 60, termine: true }] } });

/** Un professeur, une classe de deux élèves, et un défi donné à la classe. */
async function classeAvecDefi() {
  const jeton = await inscrire("m.martin");
  await donnerRole(jeton, "prof");
  assert.equal((await prof("profil", { methode: "PUT", jeton, corps: { nomAffiche: "M. Martin", matieres: ["mathematiques"], niveaux: ["4e"] } })).statut, 200);
  const classe = (await prof("classes", { jeton, corps: { nom: "4e B", matiere: "mathematiques", niveau: "4e" } })).donnees.classe;
  const invitation = (await prof("invitations", { jeton, corps: { mode: "classe", classeId: classe.id } })).donnees;
  const alix = await inscrire("eleve.alix");
  const bao = await inscrire("eleve.bao");
  for (const [j, pseudo] of [[alix, "Alix"], [bao, "Bao"]]) await prof("rejoindre", { jeton: j, corps: { code: invitation.code, pseudo, accord: VERSION_ACCORD_ELEVE } });
  const defi = await prof("activites", { jeton, corps: { type: "defi", cible: { classeId: classe.id }, notions: [MATHS] } });
  assert.equal(defi.statut, 201, JSON.stringify(defi.donnees));
  return { jeton, alix, bao, alixId: await compteId(alix), baoId: await compteId(bao), classeId: classe.id, activite: defi.donnees.id };
}

test("fermée par défaut : la route répond « introuvable » et les réponses ne portent aucune relecture", async () => {
  delete env.RELECTURES_ACTIVITES_ACTIVES;
  const { parent, enfant, enfantId, activite } = await familleAvecDefi();
  await terminer(enfant, activite);
  const r = await famille(`activites/${activite}/relire`, { jeton: parent, corps: { enfant: enfantId } });
  assert.equal(r.statut, 404);
  assert.equal(r.donnees.erreur, "introuvable");
  const tableau = (await famille("tableau", { methode: "GET", jeton: parent })).donnees;
  assert.equal(tableau.relectures, false);
  assert.equal("revuLe" in tableau.resultats[0], false);
  const vue = (await famille("mes-activites", { methode: "GET", jeton: enfant })).donnees.activites[0];
  assert.equal("revuLe" in vue.resultat, false);
  assert.equal(relectures().length, 0);
});

test("famille : le parent relit un travail terminé de son enfant, l'enfant le voit ; rien hors périmètre", async () => {
  const { parent, enfant, enfantId, activite } = await familleAvecDefi();
  const relire = (jeton, corps = { enfant: enfantId }) => famille(`activites/${activite}/relire`, { jeton, corps });
  assert.equal((await relire(parent, {})).donnees.erreur, "corps-invalide");
  const avant = await relire(parent);
  assert.equal(avant.statut, 404, "travail pas encore remis");
  assert.equal(avant.donnees.erreur, "travail-non-remis-ou-hors-perimetre");

  await terminer(enfant, activite);
  const r = await relire(parent);
  assert.equal(r.statut, 200, JSON.stringify(r.donnees));
  assert.match(r.donnees.revuLe, /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
  assert.equal((await relire(parent)).donnees.revuLe, r.donnees.revuLe, "relire encore ne change pas la date");

  const tableau = (await famille("tableau", { methode: "GET", jeton: parent })).donnees;
  assert.equal(tableau.relectures, true);
  assert.equal(tableau.resultats.find((x) => x.activite === activite).revuLe, r.donnees.revuLe);
  const vue = (await famille("mes-activites", { methode: "GET", jeton: enfant })).donnees.activites.find((a) => a.id === activite);
  assert.equal(vue.resultat.revuLe, r.donnees.revuLe);

  // Un autre parent ne relit pas l'activité ni l'enfant d'une autre famille ; l'enfant n'a pas la route du parent.
  const autre = await inscrire("autre.parent");
  await donnerRole(autre, "parent");
  assert.equal((await relire(autre)).donnees.erreur, "travail-non-remis-ou-hors-perimetre");
  assert.equal((await relire(enfant)).statut, 403);
  assert.deepEqual(relectures().map((l) => l.origine), ["famille"], "une seule relecture, sans texte");
});

test("famille : la relecture disparaît avec l'activité, avec le lien et avec le compte", async () => {
  let f = await familleAvecDefi();
  await terminer(f.enfant, f.activite);
  await famille(`activites/${f.activite}/relire`, { jeton: f.parent, corps: { enfant: f.enfantId } });
  assert.equal(relectures().length, 1);
  assert.equal((await famille(`activites/${f.activite}/supprimer`, { jeton: f.parent, corps: {} })).statut, 204);
  assert.equal(relectures().length, 0, "activité supprimée");

  const defi = (await famille("activites", { jeton: f.parent, corps: { type: "defi", cible: { enfantId: f.enfantId }, notions: NOTIONS } })).donnees.id;
  await terminer(f.enfant, defi);
  await famille(`activites/${defi}/relire`, { jeton: f.parent, corps: { enfant: f.enfantId } });
  assert.equal((await famille(`enfants/${f.enfantId}/detacher`, { jeton: f.parent, corps: {} })).statut, 204);
  assert.equal(relectures().length, 0, "enfant détaché");

  env.DB.sqlite.close();
  env.DB = creerD1Complet();
  _reinitialiser();
  f = await familleAvecDefi();
  await terminer(f.enfant, f.activite);
  await famille(`activites/${f.activite}/relire`, { jeton: f.parent, corps: { enfant: f.enfantId } });
  assert.equal((await famille(`enfants/${f.enfantId}/supprimer`, { jeton: f.parent, corps: { motDePasseParent: MDP } })).statut, 204);
  assert.equal(relectures().length, 0, "compte de l'enfant supprimé");
});

test("professeur : relecture d'un élève de la classe qui a terminé, vue par l'élève ; effacée au retrait", async () => {
  const { jeton, alix, alixId, baoId, activite } = await classeAvecDefi();
  const relire = (eleve) => prof(`activites/${activite}/relire`, { jeton, corps: { eleve } });
  await terminer(alix, activite, prof);
  const r = await relire(alixId);
  assert.equal(r.statut, 200, JSON.stringify(r.donnees));
  assert.equal((await relire(baoId)).donnees.erreur, "travail-non-remis-ou-hors-perimetre", "Bao n'a rien remis");

  const suivi = (await prof("activites", { methode: "GET", jeton })).donnees;
  assert.equal(suivi.relectures, true);
  assert.equal(suivi.resultats.find((x) => x.eleve === alixId).revuLe, r.donnees.revuLe);
  const vue = (await prof("mes-activites", { methode: "GET", jeton: alix })).donnees.activites.find((a) => a.id === activite);
  assert.equal(vue.resultat.revuLe, r.donnees.revuLe);

  assert.equal((await prof(`eleves/${alixId}/retirer`, { jeton, corps: {} })).statut, 204);
  assert.equal(relectures().length, 0, "élève retiré de la classe");
});

test("professeur : supprimer la classe efface les relectures de ses activités et celles du professeur pour ses élèves", async () => {
  const { jeton, alix, alixId, classeId, activite } = await classeAvecDefi();
  const individuel = await prof("activites", { jeton, corps: { type: "defi", cible: { eleveId: alixId }, notions: [MATHS] } });
  assert.equal(individuel.statut, 201, JSON.stringify(individuel.donnees));
  for (const a of [activite, individuel.donnees.id]) {
    await terminer(alix, a, prof);
    assert.equal((await prof(`activites/${a}/relire`, { jeton, corps: { eleve: alixId } })).statut, 200);
  }
  // Témoin hors périmètre : une relecture d'une autre origine reste en place.
  sql().prepare("INSERT INTO relectures_activites (origine, activite_id, eleve_id, auteur_id) VALUES ('famille', 'temoin', ?, ?)").run(alixId, await compteId(jeton));
  assert.equal(relectures().length, 3);
  assert.equal((await prof(`classes/${classeId}/supprimer`, { jeton })).statut, 204);
  assert.deepEqual(relectures().map((l) => l.activite_id), ["temoin"], "activité de la classe et lien avec l'élève : relectures effacées");
});

test("droit d'accès : l'export du compte porte les relectures, côté élève comme côté adulte, et les activités de la famille", async () => {
  const { parent, enfant, enfantId, activite } = await familleAvecDefi();
  await terminer(enfant, activite);
  const r = await famille(`activites/${activite}/relire`, { jeton: parent, corps: { enfant: enfantId } });
  assert.equal(r.statut, 200, JSON.stringify(r.donnees));
  const exporter = async (jeton) => (await appeler("/api/compte-local/moi", { methode: "GET", jeton })).donnees;
  const attendu = [{ origine: "famille", activite_id: activite, eleve_id: enfantId, auteur_id: await compteId(parent), revu_le: r.donnees.revuLe }];
  const [deLEnfant, duParent] = [await exporter(enfant), await exporter(parent)];
  assert.deepEqual(deLEnfant.relectures, attendu);
  assert.deepEqual(duParent.relectures, attendu);
  // Activités données par le parent et résultats de l'enfant (ADR 0029 §8), que l'export omettait aussi.
  assert.deepEqual(deLEnfant.famille.activites.map((a) => a.id), [activite]);
  assert.deepEqual(duParent.famille.activites.map((a) => a.id), [activite]);
  assert.deepEqual(deLEnfant.famille.resultats.map((x) => [x.activite_id, x.reussis, x.total, x.termine]), [[activite, 4, 5, 1]]);
  assert.deepEqual(duParent.famille.resultats, [], "le parent n'a pas de résultat à lui");

  // Une activité donnée à toute la famille figure aussi dans l'export de l'enfant, même avant tout résultat.
  const commune = await famille("activites", { jeton: parent, corps: { type: "defi", cible: { famille: true }, notions: NOTIONS } });
  assert.equal(commune.statut, 201, JSON.stringify(commune.donnees));
  assert.deepEqual((await exporter(enfant)).famille.activites.map((a) => a.id).sort(), [activite, commune.donnees.id].sort());
  const autre = await inscrire("autre.famille");
  assert.deepEqual((await exporter(autre)).famille.activites, [], "rien d'une autre famille");
});

test("droit d'accès : l'export d'un élève porte les activités données à sa classe", async () => {
  const { jeton, alix, activite } = await classeAvecDefi();
  const exporter = async (j) => (await appeler("/api/compte-local/moi", { methode: "GET", jeton: j })).donnees.professeur.activites;
  assert.deepEqual((await exporter(alix)).map((a) => a.id), [activite], "avant tout résultat");
  await terminer(alix, activite, prof);
  assert.deepEqual((await exporter(alix)).map((a) => a.id), [activite], "sans doublon après le résultat");
  assert.deepEqual((await exporter(jeton)).map((a) => a.id), [activite], "le professeur garde ses activités");
  assert.deepEqual(await exporter(await inscrire("eleve.isole")), [], "rien pour un élève d'une autre classe");
});
