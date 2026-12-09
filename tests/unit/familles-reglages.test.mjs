import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import worker, { _reinitialiser } from "../../worker/src/index.js";
import { VERSION_CONSENTEMENT } from "../../web/comptes.js";
import { sha256Hex } from "../../web/compte-local.js";
import { creerD1Complet } from "../helpers/d1-complet.mjs";

// Réglages de l'enfant par son parent (refonte S00, lot 2 ; migration 0020) : préférences du parent pour ce profil et
// confort de lecture appliqué au compte de l'enfant. Fermés par défaut ; une révision refuse les écritures concurrentes.
const ORIGINE = "https://www.kermiclab.online";
const MDP = "Correct-Cheval-9";

let env;
beforeEach(() => {
  env = { DB: creerD1Complet(), COMPTES_LOCAUX_SECRET: "s".repeat(40), ORIGINES_AUTORISEES: ORIGINE, REGLAGES_ENFANT_ACTIFS: "true" };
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
async function inscrire(identifiant, motDePasse = MDP) {
  const r = await appeler("/api/compte-local/inscription", { corps: { identifiant, motDePasse, courriel: "contact@example.test" } });
  assert.equal(r.statut, 201, JSON.stringify(r.donnees));
  return r.donnees.jeton;
}
const compteId = async (jeton) => sql().prepare("SELECT compte_id FROM sessions_locales WHERE jeton_hash = ?").get(await sha256Hex(jeton)).compte_id;
const donnerRole = async (jeton, role) => sql().prepare("INSERT INTO attributions_roles (type_compte, compte_id, role_id) VALUES ('compte-local', ?, ?)").run(await compteId(jeton), role);
const lignes = (table) => sql().prepare(`SELECT * FROM ${table}`).all();

/** Un parent et son enfant rattaché par invitation. */
async function familleRattachee(parentId = "papa.kermic", enfantId = "noe.kermic") {
  const parent = await inscrire(parentId);
  await donnerRole(parent, "parent");
  const enfant = await inscrire(enfantId, "Petit-Renard-42");
  const { donnees: invitation } = await famille("invitation", { jeton: enfant });
  const lien = await famille("rejoindre", { jeton: parent, corps: { code: invitation.code, prenom: "Noé", trancheAge: "11-14", consentement: VERSION_CONSENTEMENT } });
  assert.equal(lien.statut, 201, JSON.stringify(lien.donnees));
  return { parent, enfant, id: lien.donnees.id };
}
const preferences = (jeton, id, corps) => famille(`enfants/${id}/preferences`, { methode: "PUT", jeton, corps });
const confort = (jeton, id, corps) => famille(`enfants/${id}/confort`, { methode: "PUT", jeton, corps });
const tableau = async (jeton) => (await famille("tableau", { methode: "GET", jeton })).donnees;
const moi = async (jeton) => (await famille("moi", { methode: "GET", jeton })).donnees;

test("fermés par défaut : routes « introuvable », tableau et situation sans réglage", async () => {
  delete env.REGLAGES_ENFANT_ACTIFS;
  const { parent, enfant, id } = await familleRattachee();
  const r = await preferences(parent, id, { revision: 0, alias: "", rythme: 15, mode: "ensemble" });
  assert.equal(r.statut, 404);
  assert.equal(r.donnees.erreur, "introuvable");
  assert.equal((await confort(parent, id, { revision: 0, texte: "agrandi", contraste: false, animations: false })).statut, 404);
  const t = await tableau(parent);
  assert.equal(t.reglages, false);
  assert.equal("reglages" in t.enfants[0], false);
  assert.equal("confort" in (await moi(enfant)).enfant, false);
  assert.equal(lignes("familles_preferences").length + lignes("familles_controles").length, 0);
});

test("préférences : valeurs par défaut, enregistrement, révision, nom d'affichage selon les règles du prénom", async () => {
  const { parent, id } = await familleRattachee();
  const t = await tableau(parent);
  assert.deepEqual(t.reglages, { rythmes: [10, 15, 20, 25, 30], modes: ["ensemble", "autonome", "alternance"], textes: ["standard", "agrandi", "tres-grand"] });
  assert.deepEqual(t.enfants[0].reglages.preferences, { revision: 0, alias: "", rythme: 15, mode: "ensemble" });

  for (const corps of [{}, { revision: 0, alias: "", rythme: 12, mode: "ensemble" }, { revision: 0, alias: "", rythme: 15, mode: "seul" },
    { revision: -1, alias: "", rythme: 15, mode: "ensemble" }, { revision: 0, alias: "", rythme: 15, mode: "ensemble", ia: true }]) {
    assert.equal((await preferences(parent, id, corps)).donnees.erreur, "corps-invalide", JSON.stringify(corps));
  }
  assert.equal((await preferences(parent, id, { revision: 0, alias: "x", rythme: 15, mode: "ensemble" })).donnees.erreur, "prenom-court");
  assert.equal((await preferences(parent, id, { revision: 0, alias: "Noé 0612345678", rythme: 15, mode: "ensemble" })).donnees.erreur, "prenom-chiffres");

  const r = await preferences(parent, id, { revision: 0, alias: "  Mon   lutin ", rythme: 20, mode: "alternance" });
  assert.equal(r.statut, 200, JSON.stringify(r.donnees));
  assert.deepEqual(r.donnees, { id, preferences: { revision: 1, alias: "Mon lutin", rythme: 20, mode: "alternance" } });
  assert.equal((await preferences(parent, id, { revision: 0, alias: "", rythme: 10, mode: "ensemble" })).statut, 409, "révision périmée");
  const vide = await preferences(parent, id, { revision: 1, alias: "", rythme: 10, mode: "autonome" });
  assert.deepEqual(vide.donnees.preferences, { revision: 2, alias: "", rythme: 10, mode: "autonome" });
  assert.equal(lignes("familles_preferences")[0].alias, null, "sans nom d'affichage, rien n'est gardé");
  assert.deepEqual((await tableau(parent)).enfants[0].reglages.preferences, vide.donnees.preferences);
});

test("confort de lecture : le parent le règle, l'enfant le reçoit avec sa situation ; rien hors périmètre", async () => {
  const { parent, enfant, id } = await familleRattachee();
  assert.deepEqual((await moi(enfant)).enfant.confort, { texte: "standard", contraste: false, animations: false });
  assert.equal((await confort(parent, id, { revision: 0, texte: "geant", contraste: false, animations: false })).donnees.erreur, "corps-invalide");
  assert.equal((await confort(parent, id, { revision: 0, texte: "agrandi", contraste: "oui", animations: false })).donnees.erreur, "corps-invalide");

  const r = await confort(parent, id, { revision: 0, texte: "tres-grand", contraste: true, animations: true });
  assert.equal(r.statut, 200, JSON.stringify(r.donnees));
  assert.deepEqual(r.donnees.confort, { revision: 1, texte: "tres-grand", contraste: true, animations: true });
  assert.deepEqual((await moi(enfant)).enfant.confort, { texte: "tres-grand", contraste: true, animations: true });
  assert.equal(lignes("familles_controles")[0].ia, 0, "l'autorisation IA attend le lot des offres");
  assert.deepEqual((await tableau(parent)).enfants[0].reglages.confort, r.donnees.confort);

  // Un autre parent, l'enfant lui-même et un identifiant inconnu n'écrivent rien.
  const autre = await inscrire("autre.parent");
  await donnerRole(autre, "parent");
  assert.equal((await confort(autre, id, { revision: 1, texte: "standard", contraste: false, animations: false })).statut, 404);
  assert.equal((await confort(enfant, id, { revision: 1, texte: "standard", contraste: false, animations: false })).statut, 403);
  assert.equal((await preferences(parent, crypto.randomUUID(), { revision: 0, alias: "", rythme: 15, mode: "ensemble" })).statut, 404);
  assert.equal("confort" in ((await moi(parent)).enfant ?? {}), false, "le parent n'est pas un enfant rattaché");
  assert.equal(lignes("familles_controles").length, 1);
});

test("durées proposées : registre FAMILLE_RYTHMES_MINUTES, repli sur les valeurs par défaut", async () => {
  env.FAMILLE_RYTHMES_MINUTES = "45,5,30";
  const { parent, id } = await familleRattachee();
  const t = await tableau(parent);
  assert.deepEqual(t.reglages.rythmes, [5, 30, 45]);
  assert.equal(t.enfants[0].reglages.preferences.rythme, 5, "15 min n'est plus proposé : première durée");
  assert.equal((await preferences(parent, id, { revision: 0, alias: "", rythme: 15, mode: "ensemble" })).donnees.erreur, "corps-invalide");
  assert.equal((await preferences(parent, id, { revision: 0, alias: "", rythme: 45, mode: "ensemble" })).statut, 200);
  env.FAMILLE_RYTHMES_MINUTES = "abc";
  assert.deepEqual((await tableau(parent)).reglages.rythmes, [10, 15, 20, 25, 30]);
});

test("effacement : au détachement, à la suppression de l'enfant et à celle du parent ; export du droit d'accès", async () => {
  let f = await familleRattachee();
  const remplir = async ({ parent, id }) => {
    assert.equal((await preferences(parent, id, { revision: 0, alias: "Lutin", rythme: 25, mode: "autonome" })).statut, 200);
    assert.equal((await confort(parent, id, { revision: 0, texte: "agrandi", contraste: false, animations: true })).statut, 200);
  };
  await remplir(f);
  const exporter = async (jeton) => (await appeler("/api/compte-local/moi", { methode: "GET", jeton })).donnees.famille.reglages;
  const exportEnfant = await exporter(f.enfant);
  assert.deepEqual(exportEnfant.preferences.map((l) => [l.enfant_id, l.alias, l.rythme, l.mode]), [[f.id, "Lutin", 25, "autonome"]]);
  assert.deepEqual(exportEnfant.confort.map((l) => [l.enfant_id, l.texte, l.contraste, l.animations, l.ia]), [[f.id, "agrandi", 0, 1, 0]]);
  assert.deepEqual(await exporter(f.parent), exportEnfant, "même contenu côté parent");

  assert.equal((await famille(`enfants/${f.id}/detacher`, { jeton: f.parent, corps: {} })).statut, 204);
  assert.equal(lignes("familles_preferences").length + lignes("familles_controles").length, 0, "enfant détaché");
  assert.deepEqual((await moi(f.enfant)).enfant, null);

  env.DB.sqlite.close();
  env.DB = creerD1Complet();
  _reinitialiser();
  f = await familleRattachee();
  await remplir(f);
  assert.equal((await famille(`enfants/${f.id}/supprimer`, { jeton: f.parent, corps: { motDePasseParent: MDP } })).statut, 204);
  assert.equal(lignes("familles_preferences").length + lignes("familles_controles").length, 0, "compte de l'enfant supprimé");

  f = await familleRattachee("maman.kermic", "lea.kermic");
  await remplir(f);
  assert.equal((await appeler("/api/compte-local/compte/supprimer", { jeton: f.parent, corps: { motDePasse: MDP } })).statut, 204);
  assert.equal(lignes("familles_preferences").length + lignes("familles_controles").length, 0, "compte du parent supprimé");
});
