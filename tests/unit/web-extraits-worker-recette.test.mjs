import { test } from "node:test";
import assert from "node:assert/strict";
import { _reinitialiser } from "../../worker/src/index.js";
import { jouerRecetteExtraits } from "../../scripts/lib/web-extraits-worker-recette.mjs";
import { creerD1Complet } from "../helpers/d1-complet.mjs";
import { sha256Hex } from "../../web/compte-local.js";

const COMPTE = "00000000-0000-4000-8000-000000000221";
const JETON = "F".repeat(43);
const PROF = "prof-college-maths";
const SUJET = { notion: "fractions", niveau: "6e", langue: "fr" };
const QUESTION = "Comment comprendre les fractions ? Exemple privé de recette.";
const EXTRAIT = {
  ...SUJET, id: "parts", url: "https://sources-recette.example.org/fractions",
  titre: "Atelier de partage", editeur: "Éditeur fictif", droit: "fixture-interne",
  consulteeLe: "2026-12-01T00:00:00.000Z", expireLe: "2026-12-05T00:00:00.000Z",
  texte: "Extrait fictif : huit parts égales permettent de représenter les huitièmes.",
};
const SORTIES = {
  avis_agent: { avis: "Commence par dessiner les parts.", citations: ["P1"] },
  reponse_lia: { intention: "apprendre", segments: [{ texte: "Commence par partager une unité.", citations: ["P1"] }] },
  reponse_professeur: {
    reponse: "Que sait-on déjà du numérateur ?", type: "question", indice_niveau: 0,
    notions: ["fractions"], action: { type: "aucune", id: "" }, passage_a: "", choix: [],
  },
};

async function preparer(t) {
  _reinitialiser();
  const db = creerD1Complet();
  t.after(() => db.sqlite.close());
  let reseau = 0;
  t.mock.method(globalThis, "fetch", async () => { reseau++; throw new Error("Réseau interdit en recette"); });
  db.sqlite.exec(`
    INSERT INTO comptes_locaux (id, identifiant_hmac, mdp_sel, mdp_hash, mdp_iterations)
      VALUES ('${COMPTE}', 'hmac', 'sel', 'hash', 1000);
    INSERT INTO sessions_locales (jeton_hash, compte_id, expire_a) VALUES ('${await sha256Hex(JETON)}', '${COMPTE}', 9999999999);
    INSERT INTO attributions_roles (type_compte, compte_id, role_id, roles, niveau)
      VALUES ('compte-local', '${COMPTE}', 'visiteur', '["visiteur"]', 'solo'), ('compte-local', 'parent', 'parent', '["parent"]', 'parent');
    INSERT INTO familles_liens (enfant_id, parent_id, prenom, tranche_age, consentement_version, origine, recherche_web)
      VALUES ('${COMPTE}', 'parent', 'A', '11-14', 'v', 'invitation', 1);
    INSERT INTO reglages (cle, valeur) VALUES ('param:WEB_RESEARCH_ACTIF', 'true');
    INSERT INTO web_research_profils VALUES ('${COMPTE}', 1, '{"lia":true,"${PROF}":true}');
    INSERT INTO web_research_agents VALUES ('lia', 1), ('${PROF}', 1);
    INSERT INTO web_research_listes VALUES ('global', 'sources-recette.example.org', 'validee');
  `);
  const modeles = [];
  const appelsV2 = [];
  const aiSimulee = { async run(_, parametres) {
    const nom = parametres.response_format.json_schema.name;
    modeles.push({ nom, messages: parametres.messages });
    return { choices: [{ message: { content: JSON.stringify(SORTIES[nom]) }, finish_reason: "stop" }],
      usage: { completion_tokens: 31, prompt_tokens: 800 } };
  } };
  async function jouer({ lia = true, corps = {}, jeton = JETON, incident, citation = "parts", corpus = [EXTRAIT] } = {}) {
    const requete = new Request(`https://api.kermiclab.test/api/${lia ? "lia" : "equipe-professorale"}`, {
      method: "POST",
      headers: { "content-type": "application/json", ...(jeton ? { authorization: `Bearer ${jeton}` } : {}) },
      body: JSON.stringify({ message: QUESTION, langue: "fr", ...(lia ? { destinataires: ["maths"] } : { agent: PROF, notion: SUJET.notion }), ...corps }),
    });
    return jouerRecetteExtraits({
      requete, db, aiSimulee, scenario: SUJET, corpus,
      horloge: () => Date.parse("2026-12-03T00:00:00.000Z"),
      synthetiser: async (passages) => {
        appelsV2.push(passages);
        if (incident) await incident();
        return { reponse: "On peut représenter un huitième avec une part sur huit.", citations: [citation] };
      },
    });
  }
  t.after(() => {
    assert.equal(reseau, 0, "aucun appel réseau, y compris si un repli est utilisé");
  });
  return { db, jouer, modeles, appelsV2 };
}

for (const lia of [true, false]) {
  const agent = lia ? "Lia avec délégation Maths" : "professeur direct";
  test(`${agent} : une citation attribuée sans changer la réponse ni le quota de recherche V1`, async (t) => {
    const { db, jouer, modeles, appelsV2 } = await preparer(t);
    const r = await jouer({ lia });
    assert.equal(r.statut, 200);
    assert.equal(r.donnees.agent, lia ? "lia" : PROF);
    assert.equal(r.donnees.sourcesWeb, undefined);
    if (lia) {
      assert.deepEqual(r.donnees.destinataires.consultes, [PROF]);
      assert.equal(r.donnees.sources[0].id, "fractions");
      assert.equal(r.donnees.texte, SORTIES.reponse_lia.segments[0].texte);
    } else {
      assert.equal(r.donnees.reponse, SORTIES.reponse_professeur.reponse);
      assert.deepEqual(r.donnees.notions, ["fractions"]);
    }
    assert.deepEqual(r.donnees.complementV2?.citations, [{
      id: EXTRAIT.id, url: EXTRAIT.url, titre: EXTRAIT.titre,
      editeur: EXTRAIT.editeur, consulteeLe: EXTRAIT.consulteeLe,
    }]);
    assert.deepEqual(appelsV2, [[{ id: EXTRAIT.id, texte: EXTRAIT.texte }]]);
    assert.deepEqual(modeles.map(({ nom }) => nom), lia ? ["avis_agent", "reponse_lia"] : ["reponse_professeur"]);
    assert.ok(!JSON.stringify(modeles).includes(EXTRAIT.texte));
    assert.ok(!JSON.stringify(r).includes(EXTRAIT.texte));
    assert.doesNotMatch(JSON.stringify(db.toutLeTexte()), /Exemple privé de recette|Extrait fictif|sources-recette\.example\.org\/fractions/);
    assert.equal(db.sqlite.prepare("SELECT count(*) AS n FROM web_research_quotas").get().n, 0);
  });

  test(`${agent} : révocation du consentement durant la synthèse, réponse intacte`, async (t) => {
    const { db, jouer, appelsV2 } = await preparer(t);
    const base = await jouer({ lia, corps: { rechercheWeb: false } });
    const avecRevocation = await jouer({ lia, incident: () => db.sqlite.exec("UPDATE familles_liens SET recherche_web = 0") });
    assert.deepEqual(appelsV2, [[{ id: EXTRAIT.id, texte: EXTRAIT.texte }]]);
    assert.equal(avecRevocation.statut, 200);
    const sansCompteurs = ({ quota, llm: { quota: quotaLia, ...llm }, ...donnees }) => ({ ...donnees, llm });
    assert.deepEqual(sansCompteurs(avecRevocation.donnees), sansCompteurs(base.donnees));
    const echanges = (r) => lia ? r.donnees.llm.quota.consommes : r.donnees.quota.utilisees;
    assert.equal(echanges(avecRevocation), echanges(base) + 1, "aucun échange supplémentaire pour la V2");
    const sansAccord = await jouer({ lia });
    assert.equal(sansAccord.donnees.complementV2, undefined);
    assert.equal(appelsV2.length, 1, "aucune sélection après révocation");
  });
}

test("Lia sans consultation n'hérite pas des restrictions d'un professeur absent", async (t) => {
  const { db, jouer, modeles } = await preparer(t);
  db.sqlite.exec(`INSERT INTO reglages (cle, valeur) VALUES ('param:MAX_CONSULTATIONS', '0');
    UPDATE web_research_agents SET internet = 0 WHERE agent = '${PROF}'`);
  const r = await jouer({ corps: { destinataires: [] } });
  assert.equal(r.statut, 200);
  assert.deepEqual(r.donnees.destinataires?.consultes, []);
  assert.ok(r.donnees.complementV2?.citations.length);
  assert.deepEqual(modeles.map(({ nom }) => nom), ["reponse_lia"]);
});

test("un blocage de Lia ne s'applique pas au professeur direct ; un blocage du professeur s'applique aux deux", async (t) => {
  const { db, jouer, appelsV2 } = await preparer(t);
  db.sqlite.exec("UPDATE web_research_agents SET internet = 0 WHERE agent = 'lia'");
  assert.equal((await jouer()).donnees.complementV2, undefined);
  assert.ok((await jouer({ lia: false })).donnees.complementV2);
  db.sqlite.exec(`UPDATE web_research_agents SET internet = (agent = 'lia')`);
  assert.equal((await jouer()).donnees.complementV2, undefined);
  assert.equal((await jouer({ lia: false })).donnees.complementV2, undefined);
  assert.equal(appelsV2.length, 1);
});

test("pas d'enrichissement sans session, en cas de refus, sur une notion non résolue ou à la demande du navigateur", async (t) => {
  const { jouer, appelsV2 } = await preparer(t);
  for (const options of [
    { jeton: null }, { lia: false, jeton: null },
    { corps: { rechercheWeb: false } }, { lia: false, corps: { rechercheWeb: false } },
    { corps: { message: "Bonjour", mentionSeule: true, notion: "fractions" } },
    { corps: { message: "Explique le théorème de Pythagore." } },
    { corps: { message: "je veux mourir" } },
    { lia: false, corps: { agent: "prof-inconnu" } },
    { lia: false, corps: { notion: "pythagore" } },
    { corpus: [{ ...EXTRAIT, niveau: "3e" }] },
  ]) assert.equal((await jouer(options)).donnees.complementV2, undefined);
  assert.equal(appelsV2.length, 0);
});

test("une référence inconnue et une session révoquée pendant la synthèse sont refusées", async (t) => {
  const { db, jouer, appelsV2 } = await preparer(t);
  assert.equal((await jouer({ citation: "inconnue" })).donnees.complementV2, undefined);
  const resultat = await jouer({ lia: false, incident: () => db.sqlite.exec("DELETE FROM sessions_locales") });
  assert.equal(resultat.statut, 200);
  assert.equal(resultat.donnees.complementV2, undefined);
  assert.equal(appelsV2.length, 2);
});
