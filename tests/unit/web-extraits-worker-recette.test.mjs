import { sansDureesDiagnosticLia } from "../helpers/diagnostic-lia.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { EXTRAIT, PROF, SORTIES, preparerScenarioExtraits } from "../helpers/web-extraits-scenario.mjs";

async function preparer(t) {
  let reseau = 0;
  t.mock.method(globalThis, "fetch", async () => { reseau++; throw new Error("Réseau interdit en recette"); });
  const scenario = await preparerScenarioExtraits();
  t.after(() => {
    scenario.db.sqlite.close();
    assert.equal(reseau, 0, "aucun appel réseau, y compris si un repli est utilisé");
  });
  return scenario;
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
    assert.deepEqual(sansDureesDiagnosticLia(sansCompteurs(avecRevocation.donnees)), sansDureesDiagnosticLia(sansCompteurs(base.donnees)));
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
